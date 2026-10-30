import { NATIVE_WAVE_PROFILE, NATIVE_WAVE_PROFILE_PROVENANCE } from './native-wave-profile';
import type { Lane, Team } from './types';

export interface NativeWaveSpawnRequest {
  team: Team; lane: Lane; unitKey: string; waveId: number; slotIndex: number;
}
export interface NativeSchedulerSlot {
  readonly slotIndex: number; readonly count: number;
  readonly variants: readonly { readonly difficulty: number; readonly unitKey: string }[];
}
export interface NativeSchedulerWave {
  readonly waveId: number; readonly nextWaveId: number; readonly repeatNum: number;
  readonly startWaitTick: number; readonly intervalTick: number; readonly effectiveSpawnIntervalTick: number;
  readonly slots: readonly NativeSchedulerSlot[];
}
export interface NativeSchedulerRegion {
  readonly team: Team; readonly lane: Lane; readonly routeId?: number; readonly waves: readonly NativeSchedulerWave[];
}
export interface NativeWaveSchedulerOptions {
  /** Explicit browser difficulty selection, not an observation of native selected mode. */
  difficulty?: number;
  /** Source-shaped override for deterministic fixtures or another independently joined scene. */
  regions?: readonly NativeSchedulerRegion[];
  /** Source-selected empty syncUpdateSR map: one ready route per native logical frame.
   * Disable only for isolated fixtures that do not model the global readiness gate. */
  routeReadinessGate?: boolean;
}
interface QueuedActor { delay: number; request: NativeWaveSpawnRequest }
interface RegionState {
  source: NativeSchedulerRegion; phase: number; elapsed: number; repeatIndex: number;
  pendingRepeat: boolean; lastEnqueue: number; transitionElapsed: number | null; queue: QueuedActor[];
}
const defaults = (): NativeSchedulerRegion[] => (['blue', 'red'] as const).flatMap(team =>
  (['top', 'mid', 'bottom'] as const).map(lane => ({ team, lane, routeId: NATIVE_WAVE_PROFILE[team][lane].routeId, waves: NATIVE_WAVE_PROFILE[team][lane].waves })));

/** Native source baseline: integer millisecond logic steps, queue-before-wave order.
 * The selected scene's empty syncUpdateSR route map permits one ready route per
 * update/logical frame. Native region insertion order is not yet bound; the browser
 * uses its declared blue/red, top/mid/bottom order. Dynamic factors, death/force
 * flags, formation placement and native mode selection remain outside this class.
 */
export class NativeWaveScheduler {
  readonly difficulty: number;
  readonly limits = NATIVE_WAVE_PROFILE_PROVENANCE.limits;
  private readonly regions: RegionState[];
  private readonly routeReadinessGate: boolean;

  constructor(options: NativeWaveSchedulerOptions = {}) {
    this.difficulty = options.difficulty ?? 1;
    this.routeReadinessGate = options.routeReadinessGate ?? true;
    this.regions = (options.regions ?? defaults()).map(source => {
      if (!source.waves.length) throw new Error('Native wave region requires a source wave chain');
      source.waves.forEach((wave, index) => {
        for (const value of [wave.startWaitTick, wave.intervalTick, wave.effectiveSpawnIntervalTick, wave.repeatNum])
          if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Native wave ticks/counts must be nonnegative integers');
        if (index + 1 < source.waves.length && wave.nextWaveId !== source.waves[index + 1].waveId)
          throw new Error('Native wave chain does not match source nextWaveId');
        for (const slot of wave.slots) {
          if (!Number.isSafeInteger(slot.count) || slot.count < 0) throw new RangeError('Invalid native source slot count');
          if (slot.count > 0 && !slot.variants.some(v => v.difficulty === this.difficulty))
            throw new Error(`No source unit variant for difficulty ${this.difficulty}, wave ${wave.waveId}, slot ${slot.slotIndex}`);
        }
      });
      return { source, phase: 0, elapsed: 0, repeatIndex: 1, pendingRepeat: false, lastEnqueue: 0, transitionElapsed: null, queue: [] };
    });
  }

  update(deltaMs: number): NativeWaveSpawnRequest[] {
    if (!Number.isSafeInteger(deltaMs) || deltaMs < 0) throw new RangeError('Native wave update requires nonnegative integer milliseconds');
    const spawned: NativeWaveSpawnRequest[] = [];
    let readyRouteTaken = false;
    for (const region of this.regions) {
      // Native SoldierRegion calls its spawner before advancing the current wave.
      // Only the old front receives this delta. Negative overshoot is not carried.
      if (region.queue.length) {
        region.queue[0].delay -= deltaMs;
        if (region.queue[0].delay <= 0 && (!this.routeReadinessGate || !readyRouteTaken)) {
          readyRouteTaken = true;
          while (region.queue.length && region.queue[0].delay <= 0) spawned.push(region.queue.shift()!.request);
        }
      }
      if (region.phase >= region.source.waves.length) continue;
      let wave = region.source.waves[region.phase];
      if (region.transitionElapsed !== null) {
        region.transitionElapsed += deltaMs;
        if (region.transitionElapsed <= wave.intervalTick) continue;
        region.phase++;
        region.elapsed = 0; region.repeatIndex = 1; region.pendingRepeat = false; region.lastEnqueue = 0; region.transitionElapsed = null;
        if (region.phase >= region.source.waves.length) continue;
        wave = region.source.waves[region.phase];
        // The native transition passes the current whole delta to the new wave.
      }
      region.elapsed += deltaMs;
      if (region.pendingRepeat) {
        if (region.elapsed - region.lastEnqueue < wave.intervalTick) continue;
        region.pendingRepeat = false; region.repeatIndex++;
      }
      if (region.elapsed < wave.startWaitTick) continue;
      let ordinal = 0;
      for (const slot of wave.slots) {
        const variant = slot.variants.find(v => v.difficulty === this.difficulty);
        for (let i = 0; i < slot.count; i++) {
          region.queue.push({ delay: ordinal++ === 0 ? 0 : wave.effectiveSpawnIntervalTick,
            request: { team: region.source.team, lane: region.source.lane, unitKey: variant!.unitKey, waveId: wave.waveId, slotIndex: slot.slotIndex } });
        }
      }
      region.lastEnqueue = region.elapsed; region.pendingRepeat = true;
      // Native finite-wave state4 is returned immediately after the final enqueue.
      if (wave.repeatNum > 0 && region.repeatIndex >= wave.repeatNum) region.transitionElapsed = 0;
    }
    return spawned;
  }

  /** Next authored batch enqueue, excluding queue births and native throttle/state overrides. */
  get nextBatchSeconds(): number {
    let next = Infinity;
    for (const region of this.regions) {
      if (region.phase >= region.source.waves.length) continue;
      const wave = region.source.waves[region.phase];
      if (region.transitionElapsed !== null) {
        const following = region.source.waves[region.phase + 1];
        if (following) next = Math.min(next, Math.max(0, wave.intervalTick - region.transitionElapsed) + following.startWaitTick);
      } else next = Math.min(next, Math.max(0, region.pendingRepeat ? wave.intervalTick - (region.elapsed - region.lastEnqueue) : wave.startWaitTick - region.elapsed));
    }
    return next / 1000;
  }
}
