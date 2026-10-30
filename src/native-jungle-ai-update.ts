/** Conditional original ObjAgent virtual80 subset; caller owns the actor/tree identities. */
export interface NativeJungleAiUpdatePrepared {
  readonly ordinaryMonsterType1: true;
  readonly controller658Null: true;
  readonly controller6c8: 0;
  readonly controller6cc: 0;
  readonly disabledDc: boolean;
  readonly resourceEnabledDd: boolean;
  readonly controllerHandleValid: boolean;
  readonly force107: boolean;
  readonly actorId: number;
  readonly logicalFrame5c: number;
  readonly configuredPeriod14: number;
}
export function nativeJungleAiUpdatePrepared(p: NativeJungleAiUpdatePrepared) {
  if (p.ordinaryMonsterType1 !== true || p.controller658Null !== true || p.controller6c8 !== 0 || p.controller6cc !== 0)
    throw new Error('Unadmitted ObjAgent scheduling branch');
  for (const n of [p.actorId,p.logicalFrame5c,p.configuredPeriod14])
    if (!Number.isInteger(n) || n<0 || n>0xffffffff) throw new Error('Expected native uint32');
  if (p.disabledDc || !p.resourceEnabledDd) return {treeUpdateCalls:0,postUpdateCalls:0,force107:p.force107} as const;
  const sum=(p.actorId+p.logicalFrame5c)>>>0;
  // ARM UDIV by zero returns zero; MSUB consequently preserves sum.
  const remainder=p.configuredPeriod14===0 ? sum : sum%p.configuredPeriod14;
  return {treeUpdateCalls:p.controllerHandleValid && (p.force107 || remainder===0)?1:0,
    postUpdateCalls:1,force107:false} as const;
}
