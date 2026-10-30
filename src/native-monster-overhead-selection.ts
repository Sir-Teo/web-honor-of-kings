/** Conditional CreateHUDPrefab source branch. Caller first excludes the outer
 * custom path, override and special-cfg routes; booleans are prepared inputs,
 * not inferred from the browser scene name or a monster's grade. */
export function nativeMonsterOverheadProfileKey(hudType: number, admission: {
  ordinaryPrefabRoute: boolean;
  isMengJingZhouHuiMap: boolean;
  isSoulGrow: boolean;
}): '7' | '8' | '4' | '4:soulGrow' | undefined {
  if (!admission.ordinaryPrefabRoute) return undefined;
  if (hudType === 7) return '7';
  if (hudType === 8) return '8';
  if (hudType !== 4 || admission.isMengJingZhouHuiMap) return undefined;
  return admission.isSoulGrow ? '4:soulGrow' : '4';
}
