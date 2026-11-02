import {BrowserPercentSlow,type PercentSlowHost} from './browser-percent-slow';
import {nativeHouYiS2PreparedSlowPercent} from './native-hou-yi-s2-slow';
export type {PercentSlowHost as AfterglowSlowHost} from './browser-percent-slow';
export const AFTERGLOW_SLOW_SOURCE = {url: '/reference/native-combat/hou-yi-s2-slow-lifecycle.json',
  sha256: '69b77db42d362dc462f812c10b515e1551eab60111d88fb77b7916f9dfa529bf', activeNativeContextObserved: false} as const;
export const AFTERGLOW_SLOW_PROFILE = {combineIds: [169290, 169291], durationMs: 2000,
  overlayRule: 3, maxOwnLayers: 1, immediateExecute: true, immediateStop: false, auxiliaryCombineId: 11002} as const;
const profile = {...AFTERGLOW_SLOW_PROFILE, amount: (rank: number, resistance44: number) => nativeHouYiS2PreparedSlowPercent({
  resolvedOrdinarySlotLevel: rank, resistanceProperty44: resistance44, previousPercent64: 0,
  sourceOverlayOne: true, ordinaryPercentMode: true, controllerAllowsMutation: true}).removedAmount};
export class BrowserHouYiS2Slow extends BrowserPercentSlow {
  constructor(ownerLifeId: string) {super(ownerLifeId, profile);}
  apply(combineId: 169290 | 169291, sourceId: number, sourceLifeId: string, fullFrameDeltaMs: number, host: PercentSlowHost,effectiveDurationMs:number=AFTERGLOW_SLOW_PROFILE.durationMs) {
    this.request(combineId, sourceId, sourceLifeId, fullFrameDeltaMs, host,effectiveDurationMs);
  }
}
