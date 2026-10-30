/** Selected BulletTriggerDuration update ordering only. Motion/collision outcomes
 * are explicit caller inputs; this is not a position, hit or pool-clock simulator.
 * Evidence: /reference/native-combat/angela-s2-movement-order.json.
 */
export interface NativeS2ResultFlags {movementStopped:boolean;hitAcceptedByte:number;eliminationByte:number}
export interface NativeS2UpdateOrderInput {
  previousMovementRelativeMs:number;
  relativeMs:number;
  motionTargetValid:boolean;
  initial:NativeS2ResultFlags;
  motionResults:readonly {movementStoppedAfter:boolean}[];
  hitResult?:{hitAcceptedByte:number;eliminationByte:number};
}
export type NativeS2UpdateCall={kind:'motion';deltaMs:number;movementRelativeMs:number}|{kind:'hit';relativeMs:number};
function flags(f:NativeS2ResultFlags){if(typeof f.movementStopped!=='boolean'||[f.hitAcceptedByte,f.eliminationByte].some(n=>!Number.isInteger(n)||n<0||n>255))throw new RangeError('Explicit native byte flags required');}
export function nativeS2DependentResult3(f:NativeS2ResultFlags){flags(f);return f.hitAcceptedByte!==0||f.eliminationByte===1||f.movementStopped;}
export function composeNativeS2BulletUpdate(input:NativeS2UpdateOrderInput){
  const {relativeMs:now,previousMovementRelativeMs:old}=input;
  if(!Number.isInteger(now)||!Number.isInteger(old)||old<0||old>now||now>858||typeof input.motionTargetValid!=='boolean')throw new RangeError('Already-admitted increasing event-relative integer clock0..858 required');
  flags(input.initial);let previous=old,f={...input.initial},stopGateLatched=false;
  const calls:NativeS2UpdateCall[]=[];
  const stop=()=>{const result=f.hitAcceptedByte!==0||f.eliminationByte!==0||f.movementStopped;if(result)stopGateLatched=true;return result;};
  if(!stop())for(let passes=2,index=0;passes>=1;passes--,index++){
    if(!input.motionTargetValid||f.movementStopped)break;
    const delta=now-previous,step=Math.trunc(delta/passes),remaining=delta-step;
    previous+=step;
    calls.push({kind:'motion',deltaMs:step,movementRelativeMs:previous});
    const result=input.motionResults[index];
    if(!result||typeof result.movementStoppedAfter!=='boolean')throw new RangeError('Explicit outcome required for each actual movement-core invocation');
    f.movementStopped=result.movementStoppedAfter;
    if(remaining<1)break;
    calls.push({kind:'hit',relativeMs:previous});
    if(!input.hitResult)throw new RangeError('Explicit hit-component outcome required for midpoint update');
    f={...f,...input.hitResult};flags(f);
    if(stop())break;
  }
  return{calls,previousMovementRelativeMs:previous,flags:f,stopGateLatched,dependentResult:nativeS2DependentResult3(f)};
}
