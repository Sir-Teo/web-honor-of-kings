import {NATIVE_ANGELA_EFFECTIVE_RANGE as P} from './native-angela-effective-range-profile';
export {NATIVE_ANGELA_EFFECTIVE_RANGE} from './native-angela-effective-range-profile';
export type NativeGuideWorldPoint={x:number;y:number;z:number};
function i32(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 input required');return n;}
function u32(n:number){if(!Number.isInteger(n)||n<0||n>4294967295)throw new RangeError('Unsigned32 parameter required');return n;}
/** Ordinary unchanged14210 row and valid installed BattleLogicUnit parameters.
 * Caller supplies actual slot extension and effective cached movement speed.
 * Undefined speed denotes an invalid/missing movement handle. This is a request
 * acceptance threshold, never a guide radius or input clamp. */
export function nativeAngelaS1EffectiveCommitThresholdRaw(slotExtensionRaw:number,cachedMovementSpeedRaw?:number,parameters:{ratio:number;time:number}={ratio:P.commitRatio,time:P.movementAllowanceTime}):number {
 const range=(P.configuredMaxAttackRangeRaw+i32(slotExtensionRaw))|0;
 if(range<0)throw new RangeError('Ordinary nonnegative configured range required');
 const ratio=u32(parameters.ratio)||10000,time=u32(parameters.time);
 const a=BigInt(range)*BigInt(ratio)/10000n;
 if(cachedMovementSpeedRaw===undefined)return Number(a);
 if(i32(cachedMovementSpeedRaw)<0)throw new RangeError('Ordinary nonnegative movement speed required');
 const allowance=BigInt(Math.imul(time,cachedMovementSpeedRaw)>>>0)/1000n;
 const b=BigInt(range)+allowance;return Number(a>b?a:b);
}
/** Only the outside-guide branch of UpdatePrefabScalerGuide, under source
 * appointType2/rule30/protect0/beyondVisualfalse/minimumOffset0. Caller provides
 * the chosen reference and managed AtkRangeExt; invocation itself is external.
 * Does not model inside-guide expansion or world→command conversion. */
export function nativeAngelaS1OutsideGuideCandidateWorld(input:NativeGuideWorldPoint,reference:NativeGuideWorldPoint,managedGuideExtensionRaw:number){
 const f=Math.fround,guideRaw=(P.configuredGuideDistanceRaw+i32(managedGuideExtensionRaw))|0;
 for(const n of[...Object.values(input),...Object.values(reference)])if(!Number.isFinite(n)||!Number.isFinite(f(n)))throw new RangeError('Finite float32 guide coordinates required');
 if(guideRaw<0)throw new RangeError('Ordinary nonnegative guide required');
 const dx=f(f(input.x)-f(reference.x)),dz=f(f(input.z)-f(reference.z));
 const length=f(Math.sqrt(f(f(f(dx*dx)+f(0))+f(dz*dz)))),distanceRaw=f(length*1000);
 if(!Number.isFinite(distanceRaw)||!(distanceRaw>f(.1)&&distanceRaw>f(guideRaw)))throw new RangeError('Outside-guide branch required');
 const scale=f(f(guideRaw)/distanceRaw);
 return{guideRaw,distanceRaw,scale,candidate:{x:f(f(dx*scale)+f(reference.x)),y:f(reference.y),z:f(f(dz*scale)+f(reference.z))}};
}
