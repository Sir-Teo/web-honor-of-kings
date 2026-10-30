import {nativeOrdinarySpawnRaw} from './native-projectile-spawn';
import type{NativeRawPoint}from'./native-movement';
export const NATIVE_BASIC_ATTACK_BIRTH_SOURCE={url:'/reference/native-combat/basic-attack-birth.json',sha256:'90f18f3d77c95f57f17afe512db29fd362d9fe38124745f1f128db3ca8b74033'}as const;
export type NativeRangedBasicRoot=14200|14201|14202|16900|16901;
export interface NativeOrdinaryBasicBirthInput {
  parentPositionAtEnterRaw:NativeRawPoint;
  parentForwardAtEnterRaw:NativeRawPoint;
  ordinaryA1B1Selected:true;
  originalFreshChildContext:true;
  actor0ObjectSpace:true;
  contextOverride1ea:false;
  sameCellZeroInteger:true;
  noAdditionalPositionOverrides:true;
}
/** Requested logical actor2 pose at actual SpawnObjectEnter. Raw physicalforward
 * is supplied as read; no normalization, aim-angle or parent scale substitution.
 * Receiver acceptance, renderer pose and child scheduling are separate. */
export function nativeOrdinaryBasicBirth(rootId:NativeRangedBasicRoot,a:NativeOrdinaryBasicBirthInput){
  if(![14200,14201,14202,16900,16901].includes(rootId))throw new RangeError('Pinned ordinary ranged basic cycle root required');
  if(a.ordinaryA1B1Selected!==true||a.originalFreshChildContext!==true||a.actor0ObjectSpace!==true||a.contextOverride1ea!==false||a.sameCellZeroInteger!==true||a.noAdditionalPositionOverrides!==true)
    throw new RangeError('Original ordinary SpawnObject pose guards required');
  const familySkillId=rootId<16000?14200:16900;
  const translation=familySkillId===14200?{x:0,y:1000,z:0}:{x:0,y:1500,z:800};
  const result=nativeOrdinarySpawnRaw(a.parentPositionAtEnterRaw,a.parentForwardAtEnterRaw,translation,false);
  return{familySkillId,requestedPositionRaw:result.position,requestedForwardRaw:{...a.parentForwardAtEnterRaw},rightRaw:result.right,acceptedNativePositionObserved:false as const};
}
