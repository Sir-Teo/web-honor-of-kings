import type {NativeArthurRawPosition as Point} from './native-arthur-s1-target-offset';
import type {NativeArthurMove12ProtectionState} from './native-arthur-move12-protection';
export {NATIVE_ARTHUR_MOVE12_ENTER_SOURCE} from './native-arthur-move12-enter-profile';
const check=(x:number)=>{if(!Number.isInteger(x)||x< -2147483648||x>2147483647)throw new RangeError('Native signed32 component required');return x;};
const point=(p:Readonly<Point>)=>{for(const k of['x','y','z']as const)check(p[k]);};
const sqrt=(n:bigint)=>{if(n<2n)return n;let a=n,b=(a+1n)/2n;while(b<a){a=b;b=(a+n/a)/2n;}return a;};
export interface NativeArthurMove12InitialTarget {
 sourceRaw:Point;requestedDestination94:Point;retainedDirection58:Point;initialDistance38:number;maxDistance194:14500;
}
/** Original3814998 pre-projection seam, not realtime target-offset. Source58 is
 * target-current with IgnoreY; scalar38 is XZlength-1500 capped at14500. Negative
 * signed length remains negative here; no realtime dot clamp is applied. */
export function nativeArthurMove12InitialTargetPrepared(input:{sourceRaw:Point;targetRaw:Point},g:{unchangedArthurA4Move12Type0Trajectory0Dest1:true;actualValidActor0Actor1CommonInitializedFrame:true;sourcePointAndEntityF4Enabled:true;noOptionalDistanceOrRecordPositionOverrides:true}) : NativeArthurMove12InitialTarget {
 for(const k of['unchangedArthurA4Move12Type0Trajectory0Dest1','actualValidActor0Actor1CommonInitializedFrame','sourcePointAndEntityF4Enabled','noOptionalDistanceOrRecordPositionOverrides']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 point(input.sourceRaw);point(input.targetRaw);
 const d={x:(input.targetRaw.x-input.sourceRaw.x)|0,y:0,z:(input.targetRaw.z-input.sourceRaw.z)|0};
 const sq=BigInt(d.x)*BigInt(d.x)+BigInt(d.z)*BigInt(d.z);
 if(sq>0x7fffffffffffffffn)throw new RangeError('Unproved native XZ squared length');
 const length=sqrt(sq);if(length>2147483647n||length===0n)throw new RangeError('Nonzero admitted initial direction required');
 const initialDistance38=Math.min(14500,Number(length)-1500);
 const scaled=[BigInt(d.x)*128n,0n,BigInt(d.z)*128n];const scaledSquare=scaled.reduce((n,v)=>n+v*v,0n);
 if(scaledSquare>0x7fffffffffffffffn)throw new RangeError('Unproved normalizer signed64 domain');
 const den=sqrt(scaledSquare);if(den>2147483647n)throw new RangeError('Unproved native normalizer sqrt domain');
 const normalized=scaled.map(v=>{const n=v*BigInt(initialDistance38);return Number(BigInt.asIntN(32,(n+(n<0n?-(den/2n):den/2n))/den));});
 return{sourceRaw:{...input.sourceRaw},requestedDestination94:{x:(input.sourceRaw.x+normalized[0])|0,y:input.sourceRaw.y,z:(input.sourceRaw.z+normalized[2])|0},retainedDirection58:d,initialDistance38,maxDistance194:14500};
}
/** Finalize only AFTER the real selected point/world providers accept the
 * initial destination unchanged. Changed projection/recovery is unsupported.
 * Resetzero is not substituted for Enter's calculated94. The successful Enter
 * branch later estimates time from38 and setsCC because literal templatee8=0. */
export function nativeArthurMove12AcceptedEnterStatePrepared(prepared:NativeArthurMove12InitialTarget,g:{actualInitialTargetHelperOutputUnmutated:true;actualInitialPointAndWorldAcceptedUnchanged:true;ordinaryC6C7FalseSameFrame0:true;allEnterActorCommandCallbacksNonMutating:true;freshResetAndLiteralSpeed30000Acceleration0CurveEmpty:true;literalEnterCCConditionE8Zero:true}){
 for(const k of['actualInitialTargetHelperOutputUnmutated','actualInitialPointAndWorldAcceptedUnchanged','ordinaryC6C7FalseSameFrame0','allEnterActorCommandCallbacksNonMutating','freshResetAndLiteralSpeed30000Acceleration0CurveEmpty','literalEnterCCConditionE8Zero']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 point(prepared.sourceRaw);point(prepared.requestedDestination94);point(prepared.retainedDirection58);check(prepared.initialDistance38);
 if(prepared.maxDistance194!==14500||prepared.initialDistance38< -1500||prepared.initialDistance38>14500||prepared.retainedDirection58.y!==0)throw new RangeError('Unchanged initial target state required');
 const time=Math.max(1,Math.trunc(Math.imul(prepared.initialDistance38,1000)/30000));
 const protection:NativeArthurMove12ProtectionState={locked80:false,destination94:[prepared.requestedDestination94.x,prepared.requestedDestination94.y,prepared.requestedDestination94.z],direction58:[prepared.retainedDirection58.x,0,prepared.retainedDirection58.z],directionReadyCC:true,remainingTravelMs19c:time,maxMoveDistance194:14500};
 return{protection,initialTime1a0:time,initialDistance38:prepared.initialDistance38,completion1a4:false as const};
}
