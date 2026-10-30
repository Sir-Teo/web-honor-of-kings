import {nativeArthurKnockupFlightCurvePrepared} from './native-arthur-knockup';
export {NATIVE_ARTHUR_KNOCKUP_PHYSICAL_SOURCE} from './native-arthur-knockup-physical-profile';
export interface NativeArthurKnockupPhysicalState {motionMs:number;curveHeightRaw:number;appliedHeightAccumulatorRaw:number}
export interface NativeArthurKnockupPhysicalAdmission {
 actualSingleGenerationValidOrdinaryCurveContext:true;
 actualActorPhysicalUpdateDeltaAndUnitMotionFactor:true;
 floatingF3TrueF9FalseEdFalseEcFalseAndNoSpecialHeightMode:true;
 noHangOverrideParentGroundTransformOrOtherMotionContributions:true;
 directInitializedCommonFramePointAndActualGroundBasePlusOffset:true;
 positionCommitAndNotificationHaveNoMutation:true;
 originalMode0GravityAnd400SetupWithoutOverrides:true;
}
const signed=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Actual signed32 field required');};
export const createNativeArthurKnockupPhysicalState=():NativeArthurKnockupPhysicalState=>({motionMs:0,curveHeightRaw:0,appliedHeightAccumulatorRaw:0});
/** Whole ordinary386efa0 numeric seam. Contextvirtual70 advances its own Actor
 * clock, returns curve(new)-curve(old); component ADDS to current physicalY and
 * clamps against actual base+offset ground. No root/AGE-clock substitution,
 * absolute-height replacement, implicit400 sample or Leave teleport. */
export function nativeArthurKnockupPhysicalPhasePrepared(previous:NativeArthurKnockupPhysicalState,input:{actualActorDeltaMs:number;currentPoint:{x:number;y:number;z:number};actualGroundYRaw:number},a:NativeArthurKnockupPhysicalAdmission){
 for(const k of['actualSingleGenerationValidOrdinaryCurveContext','actualActorPhysicalUpdateDeltaAndUnitMotionFactor','floatingF3TrueF9FalseEdFalseEcFalseAndNoSpecialHeightMode','noHangOverrideParentGroundTransformOrOtherMotionContributions','directInitializedCommonFramePointAndActualGroundBasePlusOffset','positionCommitAndNotificationHaveNoMutation','originalMode0GravityAnd400SetupWithoutOverrides']as const)if(a[k]!==true)throw new RangeError('Unresolved Actor floating/context/ground/commit branch');
 for(const v of[previous.motionMs,previous.curveHeightRaw,previous.appliedHeightAccumulatorRaw,input.actualActorDeltaMs,input.actualGroundYRaw,input.currentPoint.x,input.currentPoint.y,input.currentPoint.z])signed(v);
 if(previous.motionMs<0||previous.motionMs>400||input.actualActorDeltaMs<0)throw new RangeError('Actual admitted in-window Actor motion clock required');
 const nextMs=previous.motionMs+input.actualActorDeltaMs;if(nextMs>400)throw new RangeError('PickFly Leave/fallback must resolve before motion clock crosses400');
 const sampled=nativeArthurKnockupFlightCurvePrepared(nextMs,{actualSelectedMotionContextVirtualA8AndHeight68:true,actualGravityMode0NoChargingHurtOrExtraGravity:true,unchanged400DurationDistance0GravityMinus45:true,noActorTimeParameterOverrideOrFrameAdjustment:true,noActionSpeedVelocityOrHangOverride:true});
 const delta=(sampled.curveHeightRaw-previous.curveHeightRaw)|0,candidate=(input.currentPoint.y+delta)|0,y=Math.max(input.actualGroundYRaw,candidate),appliedDelta=(y-input.currentPoint.y)|0;
 return{state:{motionMs:nextMs,curveHeightRaw:sampled.curveHeightRaw,appliedHeightAccumulatorRaw:(previous.appliedHeightAccumulatorRaw+appliedDelta)|0},positionRequest:{...input.currentPoint,y},curveDeltaRaw:delta,appliedDeltaRaw:appliedDelta};
}
