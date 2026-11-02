export const ANGELA_S2_CONTROL_SOURCE = {
  url: '/reference/native-combat/angela-s2-control-lifecycle.json',
  sha256: '03b6e5f47bb1ce51e0037d68641bf48f8ae78b6b5b5ab90a12876fa61056c96c',
  activeNativeContextObserved: false,
} as const;
export const ANGELA_S2_CONTROL_PROFILE = {combineId: 142291, durationMs: 1000,
  overlayRule: 4, maxOwnLayers: 1, immediateExecute: true, immediateStop: false} as const;
interface Effect {sourceId: number; sourceLifeId: string; currentMs: number; entered: boolean; stopRequested: boolean; durationMs?:number}
function delta(ms: number) {
  if (!Number.isInteger(ms) || ms < 0 || ms > 1000) throw new RangeError('Bounded nonnegative integer Action delta required');
}

/** Selected ordinary control: each entered Action owns its restrictions until
 * Leave. Replacement and strict expiry queue cleanup in the shared stop drain. */
export class BrowserAngelaS2Control {
  private effects: Effect[] = [];
  private contributions = 0;
  private pendingStops = false;
  constructor(readonly ownerLifeId: string,private readonly beforeEnter?:()=>void) {
    if (!ownerLifeId) throw new RangeError('Stable target life required');
  }
  apply(sourceId: number, sourceLifeId: string, fullFrameDeltaMs: number,effectiveDurationMs:number=ANGELA_S2_CONTROL_PROFILE.durationMs) {
    delta(fullFrameDeltaMs);
    if(!Number.isInteger(effectiveDurationMs)||effectiveDurationMs<=0)throw new RangeError('Positive effective control duration required');
    if (!Number.isInteger(sourceId) || sourceId < 1 || sourceId > 4294967295 || !sourceLifeId) throw new RangeError('Stable source identity required');
    for (const effect of this.effects) if (!effect.stopRequested) {
      effect.stopRequested = true; this.pendingStops = true;
    }
    const effect: Effect = {sourceId, sourceLifeId, currentMs: 0, entered: false, stopRequested: false,...(effectiveDurationMs===ANGELA_S2_CONTROL_PROFILE.durationMs?{}:{durationMs:effectiveDurationMs})};
    this.effects.push(effect); this.step(effect, fullFrameDeltaMs);
  }
  private step(effect: Effect, ms: number) {
    if (effect.stopRequested) return;
    const requested = effect.currentMs + ms;
    if (!effect.entered && requested > 0) {this.beforeEnter?.();effect.entered = true; this.contributions++;}
    const duration=effect.durationMs??ANGELA_S2_CONTROL_PROFILE.durationMs;
    effect.currentMs = Math.min(requested, duration);
    if (requested > duration) {effect.stopRequested = true; this.pendingStops = true;}
  }
  advance(ms: number) {delta(ms); for (const effect of this.effects) this.step(effect, ms);}
  requestOwnerLoss() {
    for (const effect of this.effects) effect.stopRequested = true;
    if (this.effects.length) this.pendingStops = true;
  }
  flushStops() {
    if (!this.pendingStops) return;
    let retained = 0;
    for (const effect of this.effects) {
      if (effect.stopRequested) {if (effect.entered) this.contributions--;}
      else this.effects[retained++] = effect;
    }
    this.effects.length = retained; this.pendingStops = false;
  }
  blocksAbilities() {return this.contributions > 0;}
  remainingActionMs() {
    let remaining = 0;
    for (const effect of this.effects) if (effect.entered) remaining = Math.max(remaining, (effect.durationMs??ANGELA_S2_CONTROL_PROFILE.durationMs) - effect.currentMs);
    return remaining;
  }
  inspect() {return {ownerLifeId: this.ownerLifeId, contributions: this.contributions, effects: this.effects.map(effect => ({...effect}))};}
}
