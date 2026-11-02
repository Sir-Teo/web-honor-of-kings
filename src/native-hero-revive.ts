import {nativeHeroRegenerationHPCommitPrepared} from './native-hero-regeneration';

// Immediate ReviveContext initialization at22C3568/22C357C. HP default is unbound.
export const NATIVE_HERO_REVIVE_MANA_RATIO=10000;
export interface NativeHeroReviveResourcesInput {
  maximumHP:number;
  maximumMana:number;
  currentMana:number;
  healthRatio:number;
  resourceKind:0|1; // Source Magic0 / NoEnergy1 factory keys.
}

/** Ratio-mode3598998→2FCDBAC. Caller supplies HP ratio; no native full-HP default claim.
 * Selected getters, resource identity, positive HP permission and observers are admitted. */
export function nativeHeroReviveResourcesPrepared(input:NativeHeroReviveResourcesInput,admission:{
  unmodifiedRestorationGettersAndObservers:true;
  ordinaryHpSetterAccepted:true;
}){
  if(admission?.unmodifiedRestorationGettersAndObservers!==true||admission?.ordinaryHpSetterAccepted!==true)throw new RangeError('Resolved ordinary revival resource inputs required');
  for(const value of Object.values(input))if(!Number.isInteger(value)||value< -2147483648||value>2147483647)throw new RangeError('Signed32 revival resource inputs required');
  if(input.maximumHP<0||input.maximumMana<0||input.currentMana<0||(input.resourceKind!==0&&input.resourceKind!==1))throw new RangeError('Nonnegative resources and Magic/NoEnergy class required');
  const desiredHP=Number(BigInt.asIntN(32,BigInt(input.maximumHP)*BigInt(input.healthRatio)/10000n));
  const health=nativeHeroRegenerationHPCommitPrepared({currentHP:0,desiredHP,maximumHP:input.maximumHP},
    {positiveDeltaPermissionResolved:true,ordinarySetterNoOverride:true,noSetterHookMutation:true});
  // Magic truncates the signed low32 product. NoEnergy virtual118 is a no-op.
  const mana=input.resourceKind===1?null:Math.min(input.maximumMana,Math.max(0,
    Math.trunc(Math.imul(input.maximumMana,NATIVE_HERO_REVIVE_MANA_RATIO)/10000)));
  return{health,mana};
}
