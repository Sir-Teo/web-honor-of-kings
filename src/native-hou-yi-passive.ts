// Prepared original passive flat-AS contribution and overlay transition only.
export const NATIVE_HOU_YI_PASSIVE_PROOF = {
  "url": "/reference/native-combat/hou-yi-passive.json",
  "sha256": "9505bd3d80a8151e0335f143cd6210c0559c51f6f1f71298877f5e7142577262"
} as const;
export function nativeHouYiPassiveFlatAttackSpeedRaw(layers:number):number { if(!Number.isInteger(layers)||layers<0||layers>3) throw new RangeError("Prepared passive layers0..3 required"); return Math.imul(layers,200); }
export function nativeHouYiPassiveNextOverlay(layers:number):number { if(!Number.isInteger(layers)||layers<0||layers>3) throw new RangeError("Prepared ordinary rule4/max3 layers required"); return Math.min(layers+1,3); }
