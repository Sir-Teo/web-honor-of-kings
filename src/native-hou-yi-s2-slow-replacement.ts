/** A prepared ordinary rule3/max1 plan. Caller must perform each old effect's admitted stop/exit before starting the new one. */
export const NATIVE_HOU_YI_S2_SLOW_REPLACEMENT_PROOF = {
  url: '/reference/native-combat/hou-yi-s2-slow-replacement.json',
  sha256: '29d681de37175d4a6b377bdafb3bf341175d83a488288ef2ec7470da0af7896d',
} as const;
export function nativeHouYiS2PreparedSlowReplacement(
  combineId: 169290 | 169291,
  targetContexts: readonly {combineId:number; overlayCount:number; alreadyStopped76:boolean}[],
  resolvedEffectiveMaxOverlay: 1,
) {
  if ((combineId !== 169290 && combineId !== 169291) || resolvedEffectiveMaxOverlay !== 1) throw new Error('Only original Afterglow rule3 with resolved effective max1 is admitted.');
  const stopIndicesInOrder: number[] = [];
  for (let i=targetContexts.length-1;i>=0;i--) {
    const c=targetContexts[i]!;
    if (!Number.isInteger(c.combineId) || typeof c.alreadyStopped76 !== 'boolean') throw new Error('Requires prepared valid target-context records.');
    if (c.combineId !== combineId || c.alreadyStopped76) continue;
    if (c.overlayCount !== 1) throw new Error('Only ordinary existing overlay1 replacement is admitted.');
    stopIndicesInOrder.push(i);
  }
  return {stopIndicesInOrder,incomingOverlay:1 as const,admitIncoming:true as const};
}
