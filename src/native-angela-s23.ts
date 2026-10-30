import {NATIVE_ANGELA_S23_PROFILE as records} from './native-angela-s23-profile';
export type NativeAngelaAreaSkill=14220|14230;
function int32(value:number,label:string){
  if(!Number.isInteger(value)||value < -2147483648||value > 2147483647)throw new RangeError(`${label} must be signed32 integer`);
  return value;
}
function profile(skillId:NativeAngelaAreaSkill){
  const value=records[skillId];if(!value)throw new RangeError('Selected Angela S2/S3 skill required');return value;
}
/** Conditional per-hurt baseline; learned slot level, not hero soul level.
 * Explicit overlay admission avoids treating maxOverlay1 as a context proof. */
export function nativeAngelaS23Baseline(skillId:NativeAngelaAreaSkill,learnedRank:number,magicAttackSnapshot:number,parameterOverlay:number){
  const row=profile(skillId);int32(learnedRank,'learnedRank');
  if(learnedRank<=0)throw new RangeError('Positive ordinary learned slot level required');
  if(parameterOverlay!==1)throw new RangeError('Selected parameter overlay1 required');
  const flat=int32(row.flat+row.flatGrowth*(learnedRank-1),'ordinary grown flat parameter');
  const ap=BigInt(int32(magicAttackSnapshot,'magicAttackSnapshot'));
  return Number(BigInt.asIntN(32,BigInt(flat)+ap*BigInt(row.magicCoefficient)/BigInt(row.basis)));
}
/** Both source factors10000 still perform signed32 MUL and truncation. */
export function nativeAngelaS23PostArmorStage(skillId:NativeAngelaAreaSkill,input:number){
  const row=profile(skillId),amount=int32(input,'postArmorAmount');
  const duration=Math.trunc(Math.imul(amount,row.durationFactorBasis)/row.basis)|0;
  return Math.trunc(Math.imul(duration,row.fadeFactorBasis)/row.basis)|0;
}
