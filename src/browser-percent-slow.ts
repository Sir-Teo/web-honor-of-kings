export interface PercentSlowInputs {rank: number; resistance44: number; suppressed: boolean}
export interface PercentSlowHost {
  entryInputs(sourceId: number, sourceLifeId: string): PercentSlowInputs | undefined;
  auxiliary(phase: 0 | 2, sourceId: number): void;
}
interface Effect {
  combineId: number; sourceId: number; sourceLifeId: string; currentMs: number; entered: boolean;
  stopRequested: boolean; durationMs?:number; savedApplied114: number; snapshot: PercentSlowInputs | null;
}
function delta(ms: number) {
  if (!Number.isInteger(ms) || ms < 0 || ms > 2147481647) throw new RangeError('Bounded nonnegative integer Action delta required');
}
/** Shared ordinary percent-slow Action lifecycle. Callers admit max1 same-ID
 * replacement and queued stops; each family supplies its exact duration/amount.
 * Inputs are sampled once at positive entry, and own saved114 restores on Leave. */
export class BrowserPercentSlow {
  private effects: Effect[] = [];
  private percent64 = 0;
  private busy = false;
  private pendingStops = false;
  private requests = 0; private entries = 0; private leaves = 0; private replacements = 0;
  constructor(readonly ownerLifeId: string, private readonly profile: {combineIds: readonly number[]; durationMs: number; amount(rank: number, resistance44: number): number}) {
    if (!ownerLifeId) throw new RangeError('Stable target life required');
  }
  private idle() { if (this.busy) throw new Error('Reentrant slow callbacks unsupported'); }

  request(combineId: number, sourceId: number, sourceLifeId: string, fullFrameDeltaMs: number, host: PercentSlowHost,effectiveDurationMs=this.profile.durationMs) {
    this.idle(); delta(fullFrameDeltaMs);
    if(!Number.isInteger(effectiveDurationMs)||effectiveDurationMs<=0)throw new RangeError('Positive effective slow duration required');
    if (!this.profile.combineIds.includes(combineId)) throw new RangeError('Admitted slow combine required');
    if (!Number.isInteger(sourceId) || sourceId < 1 || sourceId > 4294967295 || !sourceLifeId) throw new RangeError('Stable source identity required');
    this.busy = true;
    try {
      for (let i = this.effects.length - 1; i >= 0; i--) if (this.effects[i].combineId === combineId && !this.effects[i].stopRequested) {
        this.effects[i].stopRequested = true; this.replacements++;
        this.pendingStops = true;
      }
      const effect: Effect = {combineId, sourceId, sourceLifeId, currentMs: 0, entered: false, stopRequested: false, savedApplied114: 0, snapshot: null,...(effectiveDurationMs===this.profile.durationMs?{}:{durationMs:effectiveDurationMs})};
      this.effects.push(effect); this.requests++;
      this.step(effect, fullFrameDeltaMs, host);
    } finally { this.busy = false; }
  }

  private step(effect: Effect, ms: number, host: PercentSlowHost) {
    if (effect.stopRequested) return;
    const requested = effect.currentMs + ms;
    if (!effect.entered && requested > 0) {
      const input = host.entryInputs(effect.sourceId, effect.sourceLifeId);
      if (!input) { effect.stopRequested = true; this.pendingStops = true; return; }
      if (typeof input.suppressed !== 'boolean') throw new TypeError('Explicit suppression snapshot required');
      const amount = input.suppressed ? 0 : this.profile.amount(input.rank, input.resistance44);
      effect.snapshot = {...input}; effect.savedApplied114 = input.suppressed ? 0 : amount;
      effect.entered = true; this.entries++;
      this.percent64 = (this.percent64 - effect.savedApplied114) | 0;
      // Suppression skips the movement mutation, not the separate11002 request.
      host.auxiliary(0, effect.sourceId);
    }
    const duration=effect.durationMs??this.profile.durationMs;
    effect.currentMs = Math.min(requested, duration);
    if (requested > duration) { effect.stopRequested = true; this.pendingStops = true; }
  }

  advance(ms: number, host: PercentSlowHost) {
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

  flushStops(host: PercentSlowHost) {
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
