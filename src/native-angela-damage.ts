import {NATIVE_ANGELA_S1_DAMAGE_PROFILE as source} from './native-angela-damage-profile';
import {NATIVE_ANGELA_PASSIVE_PROFILE as passive} from './native-angela-passive-profile';
function int32(value:number,name:string){
  if(!Number.isInteger(value)||value < -2147483648||value > 2147483647)throw new RangeError(`${name} must be signed32 integer`);
  return value;
}
/** Original ordinary rank mapping, with AP in unscaled native property2 counts.
 * No passive mark, target adjustment, crit, armor or later hurt modifier is included. */
export function nativeAngelaS1Baseline(learnedRank:number,magicAttackSnapshot:number){
  if(!Number.isInteger(learnedRank)||learnedRank<source.minimumLearnedRank||learnedRank>source.maximumLearnedRank)throw new RangeError('Ordinary learned S1 rank1..6 required');
  const ap=BigInt(int32(magicAttackSnapshot,'magicAttackSnapshot'));
  const flat=BigInt(source.flat+source.flatGrowth*(learnedRank-1));
  return Number(BigInt.asIntN(32,flat+ap*BigInt(source.magicCoefficient)/BigInt(source.basis)));
}
/** Selected native factor158 then factor154, after the caller's armor/crit stage.
 * This is one hurt pipeline stage, not a complete native final HP formula. */
export function nativeAngelaS1RepeatStage(inputStageDamage:number,repeatBasis:number){
  const amount=int32(inputStageDamage,'inputStageDamage');
  if(repeatBasis!==source.fullBasis&&repeatBasis!==source.repeatBasis)throw new RangeError('Source S1 full/repeat basis required');
  const durationStage=Math.trunc(Math.imul(amount,source.durationFactorBasis)/source.basis)|0;
  return Math.trunc(Math.imul(durationStage,repeatBasis)/source.basis)|0;
}
/** Independent142900 has fade0 and a mode0 auxiliary row: both factors10000. */
export function nativeAngelaPassivePostArmorStage(inputStageDamage:number){
  const amount=int32(inputStageDamage,'inputStageDamage');
  const durationStage=Math.trunc(Math.imul(amount,passive.durationFactorBasis)/passive.basis)|0;
  return Math.trunc(Math.imul(durationStage,passive.fadeFactorBasis)/passive.basis)|0;
}
