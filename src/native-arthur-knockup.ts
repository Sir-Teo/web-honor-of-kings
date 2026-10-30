import type {NativeArthurPrimaryExistingContext} from './native-arthur-primary-readmission';
export {NATIVE_ARTHUR_KNOCKUP_SOURCE} from './native-arthur-knockup-profile';
const clock=(n:number,max=2147483647)=>{if(!Number.isInteger(n)||n<0||n>max)throw new RangeError('Admitted native clock required');};
export interface NativeArthurKnockupFlightAdmission {
 actualSelectedMotionContextVirtualA8AndHeight68:true;
 actualGravityMode0NoChargingHurtOrExtraGravity:true;
 unchanged400DurationDistance0GravityMinus45:true;
 noActorTimeParameterOverrideOrFrameAdjustment:true;
 noActionSpeedVelocityOrHangOverride:true;
}
/** Original motion curve only, raw1000 height. Controller/world admission and
 * actual Actor motion clock are required separately. Never sample after400 or
 * silently turn the native curve's negative tail into an invented ground clamp. */
export function nativeArthurKnockupFlightCurvePrepared(actualMotionElapsedMs:number,a:NativeArthurKnockupFlightAdmission){
 for(const k of['actualSelectedMotionContextVirtualA8AndHeight68','actualGravityMode0NoChargingHurtOrExtraGravity','unchanged400DurationDistance0GravityMinus45','noActorTimeParameterOverrideOrFrameAdjustment','noActionSpeedVelocityOrHangOverride']as const)if(a[k]!==true)throw new RangeError('Unresolved PickFly controller, gravity/time/velocity/hang branch');clock(actualMotionElapsedMs,400);
 const Q=1n<<32n,mul=(x:bigint,y:bigint)=>{const negative=(x<0n)!==(y<0n),v=((x<0n?-x:x)*(y<0n?-y:y))>>32n;return negative?-v:v;};
 const time=BigInt(actualMotionElapsedMs)*Q/1000n,gravity=-45n*Q,duration=400n*Q/1000n,velocity=-(mul(gravity,duration)/2n);
 const height=mul(time,velocity)+mul(time,mul(time,gravity))/2n;
 return{curveHeightRaw:Number(mul(1000n,height)),velocityQ32:velocity,gravityQ32:gravity};
}
/** Target-owned exact166390/rule3/max1 with empty originator filter. Actual
 * replacement callbacks/cleanup remain caller-owned, across source casters. */
export function nativeArthurKnockupReadmissionPrepared(contexts:readonly NativeArthurPrimaryExistingContext[],a:{original166390TargetListRule3MaxOneAndEmptyOriginator:true;noReentrantCallbacks:true}){
 if(a.original166390TargetListRule3MaxOneAndEmptyOriginator!==true||a.noReentrantCallbacks!==true)throw new RangeError('Actual selected166390 admission required');
 for(const c of contexts)if(!Number.isInteger(c.combineId)||c.combineId<0||c.combineId>2147483647||c.overlayCount!==1||[c.contextGenerationValid,c.actionHandleValid,c.actionEnded231,c.alreadyStopped76].some(v=>typeof v!=='boolean'))throw new RangeError('Exact native context states required');
 const selected=contexts.findIndex(c=>c.combineId===166390&&c.contextGenerationValid&&c.actionHandleValid&&!c.actionEnded231),stopIndicesInSourceOrder:number[]=[];
 if(selected>=0)for(let i=contexts.length-1;i>=0;i--){const c=contexts[i];if(c.combineId===166390&&c.contextGenerationValid&&!c.alreadyStopped76)stopIndicesInSourceOrder.push(i);}
 return{admitted:true as const,selectedExistingIndex:selected<0?null:selected,stopIndicesInSourceOrder,incomingOverlay:1 as const,forcesImmediateStop:false as const};
}
