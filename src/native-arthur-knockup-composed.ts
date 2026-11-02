import {nativeArthurKnockupResistedPhysicalPhasePrepared} from './native-arthur-knockup-resisted-physical';
import {createNativeArthurKnockupPhysicalState,nativeArthurKnockupPhysicalPhasePrepared,type NativeArthurKnockupPhysicalState} from './native-arthur-knockup-physical';
export {NATIVE_ARTHUR_KNOCKUP_COMPOSED_SOURCE} from './native-arthur-knockup-composed-profile';
export interface NativeArthurKnockupPoint{x:number;y:number;z:number}
export interface NativeArthurKnockupComposedState {
 installed:boolean;floatingF3:boolean;controllerCounter240:number;trackedForbidMoveTokens:string[];physicalEa:0|1;
 curve:NativeArthurKnockupPhysicalState;pickFlyDurationMs?:number;fallbackClockMs:number;fallbackHeightRaw:number;
}
export interface NativeArthurKnockupComposedAdmission {
 actualSourceAcceptedUnmodified500And400Child?:true;
 actualSourceAcceptedNativeRescaledPickFly?:true;
 ordinaryValidNonimmuneControllerAndPhysicalOwner:true;
 noOtherMotionsOrUntrackedController1Contributions:true;
 originalGroundedEntryFlatCommonFrameAndUnitFactor:true;
 actualF9FalseEdFalseEcFalseAndNoSpecialHeightMode:true;
 noParameterFrameGravityVelocityHangOverrides:true;
 noCallbacksOrWorldCommitMutation:true;
}
const signed=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Actual signed32 field required');};
function admitted(a:NativeArthurKnockupComposedAdmission){return (a.actualSourceAcceptedUnmodified500And400Child===true||a.actualSourceAcceptedNativeRescaledPickFly===true)&&a.ordinaryValidNonimmuneControllerAndPhysicalOwner===true&&a.noOtherMotionsOrUntrackedController1Contributions===true&&a.originalGroundedEntryFlatCommonFrameAndUnitFactor===true&&a.actualF9FalseEdFalseEcFalseAndNoSpecialHeightMode===true&&a.noParameterFrameGravityVelocityHangOverrides===true&&a.noCallbacksOrWorldCommitMutation===true;}
function copy(s:NativeArthurKnockupComposedState):NativeArthurKnockupComposedState{return{...s,trackedForbidMoveTokens:[...s.trackedForbidMoveTokens],curve:{...s.curve}};}
function validate(s:NativeArthurKnockupComposedState){if(typeof s.installed!=='boolean'||typeof s.floatingF3!=='boolean'||!Number.isInteger(s.controllerCounter240)||s.controllerCounter240<0||s.controllerCounter240>2147483647||!Array.isArray(s.trackedForbidMoveTokens)||s.trackedForbidMoveTokens.some(t=>typeof t!=='string'||!t)||new Set(s.trackedForbidMoveTokens).size!==s.trackedForbidMoveTokens.length||s.controllerCounter240!==s.trackedForbidMoveTokens.length+Number(s.installed)||s.physicalEa!==Number(s.controllerCounter240>0)||![0,1].includes(s.physicalEa))throw new RangeError('Original ordinary motion state required');for(const n of[s.curve.motionMs,s.curve.curveHeightRaw,s.curve.appliedHeightAccumulatorRaw,s.fallbackClockMs,s.fallbackHeightRaw])signed(n);if(s.curve.motionMs<0||s.curve.motionMs>(s.pickFlyDurationMs??400)||s.fallbackClockMs<0||s.fallbackClockMs>2000)throw new RangeError('Bounded actual motion clock required');if(s.pickFlyDurationMs!==undefined&&(!Number.isInteger(s.pickFlyDurationMs)||s.pickFlyDurationMs<160||s.pickFlyDurationMs>400))throw new RangeError('Actual scaled PickFly160..400 required');}
function point(p:NativeArthurKnockupPoint,ground:number){signed(p.x);signed(p.y);signed(p.z);signed(ground);}
export const createNativeArthurKnockupComposedState=():NativeArthurKnockupComposedState=>({installed:false,floatingF3:false,controllerCounter240:0,trackedForbidMoveTokens:[],physicalEa:0,curve:createNativeArthurKnockupPhysicalState(),fallbackClockMs:0,fallbackHeightRaw:0});
/** Source-selected normal no-prior-motion Enter. Gate uses actual handle/
 * physical readiness/count; never a category-derived controller boolean.
 * This subset begins on ground; every overlapping counter1 contribution must be tracked.
 * Enter installs curve/counter/f3; it never teleports the physical point. */
export function nativeArthurKnockupComposedEnterPrepared(previous:NativeArthurKnockupComposedState,input:{targetHandleValid:boolean;physicalReady:boolean;existingMotionCount:number;currentPoint:NativeArthurKnockupPoint;actualGroundYRaw:number;actualPickFlyDurationMs?:number},a:NativeArthurKnockupComposedAdmission){
 validate(previous);point(input.currentPoint,input.actualGroundYRaw);if(typeof input.targetHandleValid!=='boolean'||typeof input.physicalReady!=='boolean')throw new RangeError('Actual target readiness required');signed(input.existingMotionCount);if(input.existingMotionCount<0)throw new RangeError('Actual motion count required');const state=copy(previous);
 if(!input.targetHandleValid||!input.physicalReady)return{status:'not-installed' as const,state,positionRequest:null,reason:'actual-target-handle-or-physical-unavailable'};
 if(!admitted(a)||state.installed||state.floatingF3||input.existingMotionCount!==0||input.currentPoint.y!==input.actualGroundYRaw)return{status:'unsupported' as const,state,positionRequest:null,reason:'PickFly-composed-grounded-no-prior-motion-admission-unresolved'};
 const fly=input.actualPickFlyDurationMs??400;if(!Number.isInteger(fly)||fly<160||fly>400||fly!==400&&a.actualSourceAcceptedNativeRescaledPickFly!==true)throw new RangeError('Actual source rescaled PickFly interval required');if(fly!==400)state.pickFlyDurationMs=fly;else delete state.pickFlyDurationMs;
 state.installed=true;state.floatingF3=true;state.controllerCounter240++;state.physicalEa=1;state.curve=createNativeArthurKnockupPhysicalState();return{status:'installed' as const,state,positionRequest:null};
}
/** Actual Event Leave removes the motion and its one counter1 contribution. EA remains set until the last tracked ForbidMove also leaves. It does NOT
 * write Y, clear f3 or synthesize a final curve sample at400. */
export function nativeArthurKnockupComposedLeavePrepared(previous:NativeArthurKnockupComposedState,g:{actualSourceEventLeaveDelivered:true;noCallbackMutation:true}){
 validate(previous);if(g.actualSourceEventLeaveDelivered!==true||g.noCallbackMutation!==true)throw new RangeError('Actual unmutated PickFly Leave required');const state=copy(previous);if(state.installed){state.installed=false;state.controllerCounter240--;state.physicalEa=state.controllerCounter240>0?1:0;}return{state,positionRequest:null};
}
/** Original builtin fallback context is initialized velocity0/gravity−980
 * (gravityQ32−98), kept at clock0 during curve ownership, reset on floor contact.
 * All products use original sign/truncate Q32 semantics, not a float parabola. */
function fallbackHeight(ms:number){const Q=1n<<32n,t=BigInt(ms)*Q/1000n,mul=(x:bigint,y:bigint)=>{const negative=(x<0n)!==(y<0n),v=((x<0n?-x:x)*(y<0n?-y:y))>>32n;return negative?-v:v;};return Number(mul(1000n,mul(t,mul(t,-98n*Q))/2n));}
export function nativeArthurKnockupComposedActorPrepared(previous:NativeArthurKnockupComposedState,actualActorDeltaMs:number,currentPoint:NativeArthurKnockupPoint,actualGroundYRaw:number,a:NativeArthurKnockupComposedAdmission){
 validate(previous);signed(actualActorDeltaMs);if(actualActorDeltaMs<0||actualActorDeltaMs>1000)throw new RangeError('Bounded actual Actor delta required');point(currentPoint,actualGroundYRaw);const state=copy(previous);
 if(!admitted(a)||state.pickFlyDurationMs!==undefined&&a.actualSourceAcceptedNativeRescaledPickFly!==true)return{status:'unsupported' as const,state,positionRequest:null,reason:'PickFly-Actor-context-or-world-admission-unresolved'};
 if(!state.floatingF3){state.curve.appliedHeightAccumulatorRaw=0;return{status:'ok' as const,state,positionRequest:null};}
 if(state.installed){if(state.curve.motionMs+actualActorDeltaMs>(state.pickFlyDurationMs??400))return{status:'unsupported' as const,state,positionRequest:null,reason:'actual-PickFly-Leave-required-before-Actor-crosses400'};
 if(state.pickFlyDurationMs!==undefined){
  const r=nativeArthurKnockupResistedPhysicalPhasePrepared(state.curve,{actualActorDeltaMs,actualPickFlyDurationMs:state.pickFlyDurationMs,currentPoint,actualGroundYRaw},
   {actualRescaledPickFlyEventDurationFromNativeSetDuration:true,actualSingleGenerationValidOrdinaryCurveContext:true,actualActorPhysicalUpdateDeltaAndUnitMotionFactor:true,
    floatingF3TrueF9FalseEdFalseEcFalseAndNoSpecialHeightMode:true,noHangOverrideParentGroundTransformOrOtherMotionContributions:true,
    directInitializedCommonFramePointAndActualGroundBasePlusOffset:true,positionCommitAndNotificationHaveNoMutation:true,originalMode0Distance0GravityMinus45WithoutOverrides:true});
  state.curve=r.state;return{status:'ok' as const,state,positionRequest:r.positionRequest};
 }
 const r=nativeArthurKnockupPhysicalPhasePrepared(state.curve,{actualActorDeltaMs,currentPoint,actualGroundYRaw},{actualSingleGenerationValidOrdinaryCurveContext:true,actualActorPhysicalUpdateDeltaAndUnitMotionFactor:true,floatingF3TrueF9FalseEdFalseEcFalseAndNoSpecialHeightMode:true,noHangOverrideParentGroundTransformOrOtherMotionContributions:true,directInitializedCommonFramePointAndActualGroundBasePlusOffset:true,positionCommitAndNotificationHaveNoMutation:true,originalMode0GravityAnd400SetupWithoutOverrides:true});state.curve=r.state;return{status:'ok' as const,state,positionRequest:r.positionRequest};}
 const time=state.fallbackClockMs+actualActorDeltaMs;if(time>2000)return{status:'unsupported' as const,state,positionRequest:null,reason:'fallback-time-outside-bounded-normal-profile'};const height=fallbackHeight(time),delta=(height-state.fallbackHeightRaw)|0,candidate=(currentPoint.y+delta)|0,y=Math.max(actualGroundYRaw,candidate);state.fallbackClockMs=time;state.fallbackHeightRaw=height;
 if(candidate<=actualGroundYRaw){state.floatingF3=false;state.fallbackClockMs=0;state.fallbackHeightRaw=0;state.curve.appliedHeightAccumulatorRaw=0;}else state.curve.appliedHeightAccumulatorRaw=(state.curve.appliedHeightAccumulatorRaw+((y-currentPoint.y)|0))|0;
 return{status:'ok' as const,state,positionRequest:{...currentPoint,y}};
}

/** Actual admitted literal ForbidMove uses the same controller index1 as
 * PickFly. Other source callbacks (skill mask, rotation, animations) remain
 * separate and must preserve the selected handles/physical flags here. */
export function nativeArthurKnockupForbidMoveContributionPrepared(previous:NativeArthurKnockupComposedState,input:{token:string;operation:'enter'|'leave'},g:{actual166390Or166300Or166310ForbidMoveCallback:true;ordinaryBTOnlyFalseNoOverride:true;validSameControllerNoObserverMutation:true}){
 validate(previous);
 if(typeof input.token!=='string'||!input.token||!['enter','leave'].includes(input.operation)||g.actual166390Or166300Or166310ForbidMoveCallback!==true||g.ordinaryBTOnlyFalseNoOverride!==true||g.validSameControllerNoObserverMutation!==true)throw new RangeError('Actual supported ForbidMove index1 callback required');
 const state=copy(previous),index=state.trackedForbidMoveTokens.indexOf(input.token);
 if(input.operation==='enter'){
  if(index>=0||state.controllerCounter240===2147483647)throw new RangeError('Fresh contribution and bounded actual counter required');
  state.trackedForbidMoveTokens.push(input.token);state.controllerCounter240++;state.physicalEa=1;
 }else{
  if(index<0)throw new RangeError('Matching owned ForbidMove leave required');
  state.trackedForbidMoveTokens.splice(index,1);state.controllerCounter240--;state.physicalEa=state.controllerCounter240>0?1:0;
 }
 return{state,positionRequest:null};
}
