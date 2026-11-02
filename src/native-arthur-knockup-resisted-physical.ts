import type {NativeArthurKnockupPhysicalState} from './native-arthur-knockup-physical';

export const NATIVE_ARTHUR_KNOCKUP_RESISTED_PHYSICAL_SOURCE = {
 proofUrl:'/reference/native-combat/knockup-resisted-physical.json',
 proofSha256:'0f26e88f831bac62801f15bbbc22a98d07eb8f72c870e1020a5644c63ea93c12',
} as const;

export interface NativeArthurKnockupResistedPhysicalAdmission {
 actualRescaledPickFlyEventDurationFromNativeSetDuration:true;
 actualSingleGenerationValidOrdinaryCurveContext:true;
 actualActorPhysicalUpdateDeltaAndUnitMotionFactor:true;
 floatingF3TrueF9FalseEdFalseEcFalseAndNoSpecialHeightMode:true;
 noHangOverrideParentGroundTransformOrOtherMotionContributions:true;
 directInitializedCommonFramePointAndActualGroundBasePlusOffset:true;
 positionCommitAndNotificationHaveNoMutation:true;
 originalMode0Distance0GravityMinus45WithoutOverrides:true;
}
const Q=1n<<32n;
const qmul=(x:bigint,y:bigint)=>{
 const negative=(x<0n)!==(y<0n),v=((x<0n?-x:x)*(y<0n?-y:y))>>32n;
 return negative?-v:v;
};
const signed=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Actual signed32 field required');};
const duration=(ms:number)=>{if(!Number.isInteger(ms)||ms<160||ms>400)throw new RangeError('Actual admitted rescaled PickFly event duration160..400 required');};
/** Native mode0 setup and height math. Duration is the actual rescaled event34
 * consumed by Enter, not the original400 or the containing Action length. */
export function nativeArthurKnockupResistedFlightCurvePrepared(actualMotionElapsedMs:number,actualPickFlyDurationMs:number){
 duration(actualPickFlyDurationMs);signed(actualMotionElapsedMs);
 if(actualMotionElapsedMs<0||actualMotionElapsedMs>actualPickFlyDurationMs)throw new RangeError('Actual in-window Actor motion clock required');
 const time=BigInt(actualMotionElapsedMs)*Q/1000n,gravity=-45n*Q,flyTime=BigInt(actualPickFlyDurationMs)*Q/1000n;
 const velocity=-(qmul(gravity,flyTime)/2n);
 const height=qmul(time,velocity)+qmul(time,qmul(time,gravity))/2n;
 return{curveHeightRaw:Number(qmul(1000n,height)),velocityQ32:velocity,gravityQ32:gravity};
}
/** The caller owns actual Enter/Leave delivery and fallback. This phase only
 * advances an installed ordinary curve during its admitted Actor interval. */
export function nativeArthurKnockupResistedPhysicalPhasePrepared(previous:NativeArthurKnockupPhysicalState,input:{actualActorDeltaMs:number;actualPickFlyDurationMs:number;currentPoint:{x:number;y:number;z:number};actualGroundYRaw:number},a:NativeArthurKnockupResistedPhysicalAdmission){
 for(const key of ['actualRescaledPickFlyEventDurationFromNativeSetDuration','actualSingleGenerationValidOrdinaryCurveContext','actualActorPhysicalUpdateDeltaAndUnitMotionFactor','floatingF3TrueF9FalseEdFalseEcFalseAndNoSpecialHeightMode','noHangOverrideParentGroundTransformOrOtherMotionContributions','directInitializedCommonFramePointAndActualGroundBasePlusOffset','positionCommitAndNotificationHaveNoMutation','originalMode0Distance0GravityMinus45WithoutOverrides']as const)if(a[key]!==true)throw new RangeError('Unresolved resisted PickFly physical branch');
 duration(input.actualPickFlyDurationMs);
 for(const value of [previous.motionMs,previous.curveHeightRaw,previous.appliedHeightAccumulatorRaw,input.actualActorDeltaMs,input.actualGroundYRaw,input.currentPoint.x,input.currentPoint.y,input.currentPoint.z])signed(value);
 if(previous.motionMs<0||previous.motionMs>input.actualPickFlyDurationMs||input.actualActorDeltaMs<0)throw new RangeError('Actual admitted Actor motion interval required');
 const nextMs=previous.motionMs+input.actualActorDeltaMs;
 if(nextMs>input.actualPickFlyDurationMs)throw new RangeError('Actual PickFly Leave/fallback required before curve crossing');
 const sampled=nativeArthurKnockupResistedFlightCurvePrepared(nextMs,input.actualPickFlyDurationMs);
 const delta=(sampled.curveHeightRaw-previous.curveHeightRaw)|0,candidate=(input.currentPoint.y+delta)|0,y=Math.max(input.actualGroundYRaw,candidate),appliedDelta=(y-input.currentPoint.y)|0;
 return{state:{motionMs:nextMs,curveHeightRaw:sampled.curveHeightRaw,appliedHeightAccumulatorRaw:(previous.appliedHeightAccumulatorRaw+appliedDelta)|0},positionRequest:{...input.currentPoint,y},curveDeltaRaw:delta,appliedDeltaRaw:appliedDelta};
}
