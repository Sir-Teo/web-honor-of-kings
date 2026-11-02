import {BrowserPercentSlow,type PercentSlowHost} from './browser-percent-slow';
export type {PercentSlowInputs as AngelaSlowInputs,PercentSlowHost as AngelaSlowHost} from './browser-percent-slow';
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

export function angelaS2SlowAppliedAmount(rank: number, resistance44: number) {
  if (!Number.isInteger(rank) || rank < 1 || rank > 65535) throw new RangeError('Positive bounded resolved source rank required');
  if (!Number.isInteger(resistance44) || resistance44 < 0 || resistance44 > 10000) throw new RangeError('Prepared resistance44 in 0..10000 required');
  const amount = (ANGELA_S2_SLOW_PROFILE.baseBasisPoints + Math.imul(rank - 1, ANGELA_S2_SLOW_PROFILE.growthBasisPoints)) | 0;
  return resistance44 > 0 ? Math.trunc(Math.imul(amount, 10000 - resistance44) / 10000) | 0 : amount;
}

const profile = {combineIds: [ANGELA_S2_SLOW_PROFILE.combineId], durationMs: ANGELA_S2_SLOW_PROFILE.durationMs, amount: angelaS2SlowAppliedAmount};
export class BrowserAngelaS2Slow extends BrowserPercentSlow {
  constructor(ownerLifeId: string) {super(ownerLifeId, profile);}
  apply(sourceId: number, sourceLifeId: string, fullFrameDeltaMs: number, host: PercentSlowHost,effectiveDurationMs:number=ANGELA_S2_SLOW_PROFILE.durationMs) {
    this.request(ANGELA_S2_SLOW_PROFILE.combineId, sourceId, sourceLifeId, fullFrameDeltaMs, host,effectiveDurationMs);
  }
}
