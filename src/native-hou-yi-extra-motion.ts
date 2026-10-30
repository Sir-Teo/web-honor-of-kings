import {nativeOrdinarySpawnRaw} from './native-projectile-spawn';
import {nativeFloorSquareRoot64,type NativeRawPoint} from './native-movement';
import {nativeBezierNoAccelerationClock,prepareNativeHouYiExtraBezier} from './native-hou-yi-bezier';
import {NATIVE_HOU_YI_EXTRA_MOTION} from './native-hou-yi-extra-motion-profile';
export {NATIVE_HOU_YI_EXTRA_MOTION,NATIVE_HOU_YI_EXTRA_FANOUT,NATIVE_HOU_YI_EXTRA_MOTION_SOURCE} from './native-hou-yi-extra-motion-profile';
function i32(v:number){if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 native input required');return v;}
function point(p:NativeRawPoint){for(const v of Object.values(p))i32(v);return p;}
function admit(a:object,keys:readonly string[]){for(const k of keys)if((a as Record<string,unknown>)[k]!==true)throw new RangeError(`Unadmitted ${k}`);}
export function nativeHouYiExtraBirthPrepared(parentRaw:NativeRawPoint,forwardRaw:NativeRawPoint,a:{actualActor0PrimaryPhysicalPoseAtEnter:true;ordinaryObjectSpace0AndContextOverride1eaFalse:true;integerCommonCellZero:true}){
 admit(a,['actualActor0PrimaryPhysicalPoseAtEnter','ordinaryObjectSpace0AndContextOverride1eaFalse','integerCommonCellZero']);point(parentRaw);point(forwardRaw);return nativeOrdinarySpawnRaw(parentRaw,forwardRaw,{x:-300,y:1700,z:0},false).position;
}
/** Ordinary endpoint offset0 uses the target physical center directly. The
 * native height stage adds ActorInfo+d8 and ActorRoot+380 with signed32 wrap. */
export function nativeHouYiExtraDestinationPrepared(targetRaw:NativeRawPoint,targetBulletHeightRaw:number,targetRoot380Raw:number,a:{validActionActor1AndPrimaryPhysicalPosition:true;actualNativeActorInfoHeightAndRoot380:true;unchangedZeroOffsetNoTargetPositionOverride:true;integerCommonCellZero:true}){
 admit(a,['validActionActor1AndPrimaryPhysicalPosition','actualNativeActorInfoHeightAndRoot380','unchangedZeroOffsetNoTargetPositionOverride','integerCommonCellZero']);point(targetRaw);i32(targetBulletHeightRaw);i32(targetRoot380Raw);return{x:targetRaw.x,y:(targetRaw.y+((targetBulletHeightRaw+targetRoot380Raw)|0))|0,z:targetRaw.z};
}
const entry=(name:keyof typeof NATIVE_HOU_YI_EXTRA_MOTION)=>{const v=NATIVE_HOU_YI_EXTRA_MOTION[name];if(!v)throw new RangeError('Selected extra motion leaf required');return v;};
const tuple=(p:NativeRawPoint)=>[p.x,p.y,p.z] as const;
export function nativeHouYiExtraInitialClockPrepared(name:keyof typeof NATIVE_HOU_YI_EXTRA_MOTION,startRaw:NativeRawPoint,endRaw:NativeRawPoint,requestedEventLocalMs:number,a:{selectedMotionTrackAndConditionsAdmitted:true;unchangedNoAccelerationOrDistanceScaling:true;integerCommonCellZero:true}){
 admit(a,['selectedMotionTrackAndConditionsAdmitted','unchangedNoAccelerationOrDistanceScaling','integerCommonCellZero']);point(startRaw);point(endRaw);const dx=BigInt((endRaw.x-startRaw.x)|0),dz=BigInt((endRaw.z-startRaw.z)|0),squared=dx*dx+dz*dz;if(squared>0x7fffffffffffffffn)throw new RangeError('Ordinary source chord overflow excluded');const distance=Number(nativeFloorSquareRoot64(squared));return{...nativeBezierNoAccelerationClock(distance,entry(name).speedRaw,requestedEventLocalMs),initialHorizontalDistanceRaw:distance,successfulHitAdmitted:false as const};
}
/** Rebuild controls from original start and latest admitted endpoint. This
 * deliberately returns no replacement duration: keep the initial clock. */
export function nativeHouYiExtraRetargetCurvePrepared(name:keyof typeof NATIVE_HOU_YI_EXTRA_MOTION,originalStartRaw:NativeRawPoint,currentEndRaw:NativeRawPoint,a:{selectedMotionTrackAndConditionsAdmitted:true;ordinaryFixEndFalseAndNoDistanceScaling:true;integerCommonCellZero:true}){
 admit(a,['selectedMotionTrackAndConditionsAdmitted','ordinaryFixEndFalseAndNoDistanceScaling','integerCommonCellZero']);point(originalStartRaw);point(currentEndRaw);return prepareNativeHouYiExtraBezier(tuple(originalStartRaw),tuple(currentEndRaw),entry(name).controlXRaw);
}
