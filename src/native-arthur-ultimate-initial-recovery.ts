import type{NativeRawInt3}from'./native-navigation-wall-kernels';
import type{NativeArthurUltimateMoveInitialTarget,NativeArthurUltimateMoveProtectionState}from'./native-arthur-ultimate-move';
export{NATIVE_ARTHUR_ULTIMATE_MOVE_ADAPTER_SOURCE}from'./native-arthur-ultimate-move-adapter-profile';
const point=(p:NativeRawInt3)=>{for(const v of p)if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Native signed32 point required');};
const arr=(p:{x:number;y:number;z:number}):NativeRawInt3=>[p.x,p.y,p.z];
const sqrt=(n:bigint)=>{if(n<2n)return n;let a=n,b=(a+1n)/2n;while(b<a){a=b;b=(a+n/a)/2n;}return a;};
/** Original initial recovery caller under a successful final Enter and accepted
 * common world validation. Search success changes94, FULLXYZ58 andXZdistance38;
 * search failure changes ONLYC5. Final WORLD projection/recovery is unadmitted.
 * Actual ground OUTPUT is consumed even if its native boolean wasfalse. */
export function nativeArthurUltimateMoveInitialRecoveryPrepared(input:{initial:NativeArthurUltimateMoveInitialTarget;search:{success:boolean;positionRaw:NativeRawInt3};groundOutputHeightRaw?:number;worldAccepted:boolean},g:{actualInitialPointRejectedAndOriginalSearchResultResolved:true;originalU1Move9Type0Trajectory0ForceForwardTargetFalse:true;freshC5True1acFalseC6C7FalseAndNoOverrides:true;actualFinalWorldEmptyAndEnterReturnsSuccess:true;noInterveningActorOrCommandCallbackMutation:true}){
 for(const k of['actualInitialPointRejectedAndOriginalSearchResultResolved','originalU1Move9Type0Trajectory0ForceForwardTargetFalse','freshC5True1acFalseC6C7FalseAndNoOverrides','actualFinalWorldEmptyAndEnterReturnsSuccess','noInterveningActorOrCommandCallbackMutation']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 if(typeof input.search.success!=='boolean'||typeof input.worldAccepted!=='boolean')throw new RangeError('Explicit source provider outcome required');
 const source=arr(input.initial.sourceRaw);let destination=arr(input.initial.requestedDestination94),direction=arr(input.initial.retainedDirection58),distance=input.initial.initialDistance38;
 point(source);point(destination);point(direction);point(input.search.positionRaw);
 if(!Number.isInteger(distance)||distance< -1000||distance>16000||input.initial.maxDistance194!==16000)throw new RangeError('Unchanged pre-projection initial target required');
 if(!input.worldAccepted)return{status:'unsupported' as const,reason:'initial-world-projection-recovery-not-admitted'};
 if(input.search.success){
  const height=input.groundOutputHeightRaw;if(height===undefined||!Number.isInteger(height)||height< -2147483648||height>2147483647)throw new RangeError('Actual signed32 ground OUTPUT required');
  destination=[input.search.positionRaw[0],height,input.search.positionRaw[2]];
  direction=[(destination[0]-source[0])|0,(destination[1]-source[1])|0,(destination[2]-source[2])|0];
  const x=BigInt(direction[0]),z=BigInt(direction[2]),square=x*x+z*z;if(square>0x7fffffffffffffffn)throw new RangeError('Unproved native XZ length domain');
  const n=sqrt(square);if(n>2147483647n)throw new RangeError('Unproved signed32 distance result');distance=Number(n);
 }
 const time=Math.max(1,Math.trunc(Math.imul(distance,1000)/25000));
 const protection:NativeArthurUltimateMoveProtectionState={locked80:false,destination94:destination,direction58:direction,directionReadyCC:true,remainingTravelMs19c:time,maxMoveDistance194:16000};
 return{status:'resolved' as const,protection,initialDistance38:distance,initialTime1a0:time,ignoreCollisionC5:input.search.success,special1ac:false as const,skipFurtherEnter1a5:false as const,completion1a4:false as const,groundResolverRequested:input.search.success,groundResolverBooleanConsumed:false as const,actorPositionCommitted:false as const};
}
