import {nativeDirectionDisplacementRaw,type NativeRawPoint} from './native-movement';
export const NATIVE_BASIC_ATTACK_DESTINATION_SOURCE={url:'/reference/native-combat/basic-attack-destination.json',sha256:'af5c75efb2265eae74be056ce7554e6e3b68cc2a3ae4f22e1ce179c1d7a6d2a1',codeVersion:'12.1.1.6'} as const;
export interface NativeBasicDestinationInput {
 movingPositionRaw:NativeRawPoint;targetPositionRaw:NativeRawPoint;
 /** Effective native CActorInfo.iCollisionSize.x, not an inferred collider radius. */
 targetCollisionSizeXRaw:number;
 /** Effective native CActorInfo.iBulletHeight (+d8). */
 targetBulletHeightRaw:number;
 /** Reset defaults0, but later/current changes are caller-owned. */
 targetActorRoot380Raw:number;
 ordinaryMoveTypeZeroGravityZero:true;targetPrecisePosition:false;
 validTargetAndNativeActorInfo:true;sameCellZeroInteger:true;unchangedPreparedInputs:true;
}
function integer(v:number){if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw new RangeError('Signed32 native destination input required');return v;}
const point=(p:NativeRawPoint)=>({x:integer(p.x),y:integer(p.y),z:integer(p.z)});
/** Source2efae94. Does not read actors, choose runtime fields, apply receiver
 * correction, or admit reached/damage. Explicit effective inputs only. */
export function nativeOrdinaryBasicDestination(input:NativeBasicDestinationInput){
 if(input.ordinaryMoveTypeZeroGravityZero!==true||input.targetPrecisePosition!==false||input.validTargetAndNativeActorInfo!==true||input.sameCellZeroInteger!==true||input.unchangedPreparedInputs!==true)throw new RangeError('Explicit ordinary destination producer guards required');
 const m=point(input.movingPositionRaw),t=point(input.targetPositionRaw),size=integer(input.targetCollisionSizeXRaw),height=integer(input.targetBulletHeightRaw),extra=integer(input.targetActorRoot380Raw);
 const delta={x:(m.x-t.x)|0,y:0,z:(m.z-t.z)|0};
 if((BigInt(delta.x)**2n+BigInt(delta.z)**2n)<<14n>0x7fffffffffffffffn)throw new RangeError('Scaled norm overflow outside destination subset');
 const normalized=nativeDirectionDisplacementRaw(delta,1000);
 const scaled=(v:number)=>{const n=BigInt(v)*BigInt(size);return Number(BigInt.asIntN(32,(n+(n<0n?-500n:500n))/1000n));};
 const offset={x:scaled(normalized.x),y:scaled(normalized.y),z:scaled(normalized.z)};
 return{resolvedDestinationRaw:{x:(t.x+offset.x)|0,y:(t.y+offset.y+((height+extra)|0))|0,z:(t.z+offset.z)|0},horizontalDirectionRaw:normalized,offsetRaw:offset,acceptedNativePositionObserved:false as const};
}
