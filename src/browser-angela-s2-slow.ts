export const ANGELA_S2_SLOW_PROFILE = {
  combineId: 142290, durationMs: 1500, baseBasisPoints: 3000, growthBasisPoints: 600,
  overlayRule: 4, maxOwnLayers: 1, immediateExecute: true, immediateStop: false,
  auxiliaryCombineId: 11002,
} as const;
export const ANGELA_S2_SLOW_SOURCE = {
  url: '/reference/native-combat/angela-s2-slow.json',
  sha256: '51a14d9aab19b2a6c349366d81da5563d19b7b073cb5334d42e9b551f96004f4',
  activeNativeStatusObserved: false,
} as const;

export interface AngelaSlowInputs {rank: number; resistance44: number; suppressed: boolean}
export interface AngelaSlowHost {
  entryInputs(sourceId: number, sourceLifeId: string): AngelaSlowInputs | undefined;
  auxiliary(phase: 0 | 2, sourceId: number): void;
}
interface Effect {
  sourceId: number; sourceLifeId: string; currentMs: number; entered: boolean;
  stopRequested: boolean; savedApplied114: number; snapshot: AngelaSlowInputs | null;
}
function delta(ms: number) {
  if (!Number.isInteger(ms) || ms < 0 || ms > 2147482147) throw new RangeError('Bounded nonnegative integer Action delta required');
}
export function angelaS2SlowAppliedAmount(rank: number, resistance44: number) {
  if (!Number.isInteger(rank) || rank < 1 || rank > 65535) throw new RangeError('Positive bounded resolved source rank required');
  if (!Number.isInteger(resistance44) || resistance44 < 0 || resistance44 > 10000) throw new RangeError('Prepared resistance44 in 0..10000 required');
  const amount = (ANGELA_S2_SLOW_PROFILE.baseBasisPoints + Math.imul(rank - 1, ANGELA_S2_SLOW_PROFILE.growthBasisPoints)) | 0;
  return resistance44 > 0 ? Math.trunc(Math.imul(amount, 10000 - resistance44) / 10000) | 0 : amount;
}

/** Target-owned ordinary142290. Rule4 replaces eligible same-ID contexts across
 * casters. Old contributions survive until an explicit shared Action stop drain.
 * Host inputs are sampled once on positive entry; Leave restores saved114. */
export class BrowserAngelaS2Slow {
  private effects: Effect[] = [];
  private percent64 = 0;
  private busy = false;
  private pendingStops = false;
  private requests = 0; private entries = 0; private leaves = 0; private replacements = 0;
  constructor(readonly ownerLifeId: string) {
    if (!ownerLifeId) throw new RangeError('Stable target life required');
  }
  private idle() { if (this.busy) throw new Error('Reentrant slow callbacks unsupported'); }

  apply(sourceId: number, sourceLifeId: string, fullFrameDeltaMs: number, host: AngelaSlowHost) {
    this.idle(); delta(fullFrameDeltaMs);
    if (!Number.isInteger(sourceId) || sourceId < 1 || sourceId > 4294967295 || !sourceLifeId) throw new RangeError('Stable source identity required');
    this.busy = true;
    try {
      for (let i = this.effects.length - 1; i >= 0; i--) if (!this.effects[i].stopRequested) {
        this.effects[i].stopRequested = true; this.replacements++;
        this.pendingStops = true;
      }
      const effect: Effect = {sourceId, sourceLifeId, currentMs: 0, entered: false, stopRequested: false, savedApplied114: 0, snapshot: null};
      this.effects.push(effect); this.requests++;
      this.step(effect, fullFrameDeltaMs, host);
    } finally { this.busy = false; }
  }

  private step(effect: Effect, ms: number, host: AngelaSlowHost) {
    if (effect.stopRequested) return;
    const requested = effect.currentMs + ms;
    if (!effect.entered && requested > 0) {
      const input = host.entryInputs(effect.sourceId, effect.sourceLifeId);
      if (!input) { effect.stopRequested = true; this.pendingStops = true; return; }
      if (typeof input.suppressed !== 'boolean') throw new TypeError('Explicit suppression snapshot required');
      const amount = input.suppressed ? 0 : angelaS2SlowAppliedAmount(input.rank, input.resistance44);
      effect.snapshot = {...input}; effect.savedApplied114 = input.suppressed ? 0 : amount;
      effect.entered = true; this.entries++;
      this.percent64 = (this.percent64 - effect.savedApplied114) | 0;
      // Suppression skips the movement mutation, not the separate11002 request.
      host.auxiliary(0, effect.sourceId);
    }
    effect.currentMs = Math.min(requested, ANGELA_S2_SLOW_PROFILE.durationMs);
    if (requested > ANGELA_S2_SLOW_PROFILE.durationMs) { effect.stopRequested = true; this.pendingStops = true; }
  }

  advance(ms: number, host: AngelaSlowHost) {
    this.idle(); delta(ms); this.busy = true;
    try {
      const count = this.effects.length;
      for (let i = 0; i < count; i++) this.step(this.effects[i], ms, host);
    } finally { this.busy = false; }
  }

  requestOwnerLoss() {
    this.idle();
    for (const effect of this.effects) effect.stopRequested = true;
    if (this.effects.length) this.pendingStops = true;
  }

  flushStops(host: AngelaSlowHost) {
    this.idle(); if (!this.pendingStops) return; this.busy = true;
    try {
      for (const effect of this.effects) if (effect.stopRequested && effect.entered) {
        this.percent64 = (this.percent64 + effect.savedApplied114) | 0;
        effect.entered = false;
        this.leaves++; host.auxiliary(2, effect.sourceId);
      }
      this.effects = this.effects.filter(effect => !effect.stopRequested);
      this.pendingStops = false;
    } finally { this.busy = false; }
  }

  movementPercentBasisPoints() { return this.percent64; }
  inspect() {
    return {ownerLifeId: this.ownerLifeId, percent64: this.percent64,
      effects: this.effects.map(effect => ({...effect, snapshot: effect.snapshot ? {...effect.snapshot} : null})),
      requests: this.requests, entries: this.entries, leaves: this.leaves, replacements: this.replacements};
  }
}
