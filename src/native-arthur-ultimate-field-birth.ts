import type{NativeRawPoint as Point}from'./native-movement';
import{nativeOrdinarySpawnRaw}from'./native-projectile-spawn';
import{nativeFlatNavPointNode,type NativeFlatNavMesh}from'./native-flat-navigation-resolver';
import{NATIVE_FLAT_NAV_MESH}from'./native-flat-navigation-mesh-profile';
import{nativeGroundBarycentricHeightRaw}from'./native-arthur-prepared-ground';
import type{NativeRawInt3}from'./native-navigation-wall-kernels';
export{NATIVE_ARTHUR_ULTIMATE_FIELD_BIRTH_SOURCE}from'./native-arthur-ultimate-field-birth-profile';
export interface NativeArthurUltimateFieldSourcePose{positionRaw:Point;forwardRaw:Point}
export interface NativeArthurUltimateFieldBirthAdmission{
 actualU1Track17SpawnBulletAndU1B1Track2SpawnObject3:true;
 actualChildSpawnObjectEnterAndGenerationValidActionActor0:true;
 actualStandardFreshContext1eaFalseAndNoInterveningOverride:true;
 actualObjectSpace0SourcePrimaryPhysicalPoseCommonIntegerFrame0:true;
 actualOmittedParentMinus1AndNoOptionalSpawnModifiers:true;actualMinus1ActorLookupReturnsInvalidGlobalHandle:true;
 noInterveningPoseProviderOrCallbackMutation:true;
}
export interface NativeArthurUltimateFieldGroundAdmission{
 selectedFrozenPrimaryRegistryFirstAndEnabledMaskOverride:true;
 frozenFullGridGeometryAndCandidateOrderResolved:true;
 sameIntegerFrame0PrimaryIdentityTransformAndWorldY0:true;
 noInterveningRegistryOrTransformMutation:true;
}
function point(p:Point){for(const k of['x','y','z']as const)if(!Number.isInteger(p[k])||p[k]< -2147483648||p[k]>2147483647)throw new RangeError('Native signed32 spawn point required');return{x:p.x,y:p.y,z:p.z};}
function admit(a:NativeArthurUltimateFieldBirthAdmission){for(const k of['actualU1Track17SpawnBulletAndU1B1Track2SpawnObject3','actualChildSpawnObjectEnterAndGenerationValidActionActor0','actualStandardFreshContext1eaFalseAndNoInterveningOverride','actualObjectSpace0SourcePrimaryPhysicalPoseCommonIntegerFrame0','actualOmittedParentMinus1AndNoOptionalSpawnModifiers','actualMinus1ActorLookupReturnsInvalidGlobalHandle','noInterveningPoseProviderOrCallbackMutation']as const)if(a[k]!==true)throw new RangeError(`Unproved ${k}`);}
const sqrt=(n:bigint)=>{if(n<2n)return n;let x=n,y=(x+1n)/2n;while(y<x){x=y;y=(x+n/x)/2n;}return x;};
/** Original2e019f0 copies physical F, then17b ignoresY only AFTER affine
 * translation. Source only normalizes when original outputY is nonzero. */
export function nativeArthurUltimateFieldPosePrepared(source:NativeArthurUltimateFieldSourcePose,a:NativeArthurUltimateFieldBirthAdmission){
 admit(a);const p=point(source.positionRaw),f=point(source.forwardRaw);
 for(const n of Object.values(f))if(Math.abs(n)>1000000)throw new RangeError('Unproved spawn affine/normalizer domain');
 const preGroundPositionRaw={...nativeOrdinarySpawnRaw(p,f,{x:0,y:0,z:1000},false).position};let forwardRaw={...f};let directionNormalized=false;
 if(f.y!==0){forwardRaw.y=0;if(f.x===0&&f.z===0)forwardRaw={x:0,y:0,z:0};else{
  const x=BigInt(f.x)*128n,z=BigInt(f.z)*128n,d=sqrt(x*x+z*z),half=d/2n;
  const n=(v:bigint)=>Number(BigInt.asIntN(32,(v*1000n+(v<0n?-half:half))/d));forwardRaw={x:n(x),y:0,z:n(z)};directionNormalized=true;
 }}
 return{preGroundPositionRaw,forwardRaw,directionNormalized,actorPositionCommitted:false as const};
}
export type NativeArthurUltimateFieldPreparedPose=ReturnType<typeof nativeArthurUltimateFieldPosePrepared>;
/** Source worker2dfefd4..2dff018: onGround actual2384c40 maskFFFF mutatesY.
 * A sourcefalse forcesY0 even if the provider wrote another outputY. This
 * accepts an actual resolved failure, never infers failure from missing data. */
export function nativeArthurUltimateFieldOnGroundResultPrepared(prepared:NativeArthurUltimateFieldPreparedPose,ground:{source2384c40Success:boolean;mutatedPointRaw:Point},a:{actualOriginal2384c40CalledWithMask65535:true;actualIntegerCell0OutputAndNoCallbackMutation:true}){
 if(a.actualOriginal2384c40CalledWithMask65535!==true||a.actualIntegerCell0OutputAndNoCallbackMutation!==true)throw new RangeError('Actual U1onGround provider required');
 const before=point(prepared.preGroundPositionRaw),after=point(ground.mutatedPointRaw);if(typeof ground.source2384c40Success!=='boolean'||after.x!==before.x||after.z!==before.z)throw new RangeError('Source2384c40 only mutatesY on the selected integerframe path');
 return{positionRaw:{x:before.x,y:ground.source2384c40Success?after.y:0,z:before.z},forwardRaw:point(prepared.forwardRaw),groundSucceeded:ground.source2384c40Success,actorPositionCommitted:false as const};
}
/** Dedicated POSITIVE primary2384c40→35b3e24 query. Authored caller mask65535
 * includes flag32 raised triangles; do not reuse movement mask129. A missing
 * primary triangle remainsunsupported because actual other-map fallback isopen. */
export function nativeArthurUltimateFieldGroundPrepared(position:Point,a:NativeArthurUltimateFieldGroundAdmission){
 for(const k of['selectedFrozenPrimaryRegistryFirstAndEnabledMaskOverride','frozenFullGridGeometryAndCandidateOrderResolved','sameIntegerFrame0PrimaryIdentityTransformAndWorldY0','noInterveningRegistryOrTransformMutation']as const)if(a[k]!==true)throw new RangeError(`Unproved ${k}`);
 const p=point(position);if(p.x< -59858||p.x>59158||p.z< -59858||p.z>59158)return{status:'unsupported' as const,reason:'U1ground-outside-positive-primary-bounds'};
 const mesh:NativeFlatNavMesh=NATIVE_FLAT_NAV_MESH,nodeIndex=nativeFlatNavPointNode(mesh,[p.x,p.y,p.z],65535,0);if(nodeIndex===null)return{status:'unsupported' as const,reason:'U1ground-primary-miss-other-map-query-unresolved'};
 const triangle=mesh.nodes[nodeIndex].indices.map(i=>mesh.vertices[i])as[NativeRawInt3,NativeRawInt3,NativeRawInt3];const height=nativeGroundBarycentricHeightRaw(triangle,[p.x,p.y,p.z]);
 return{status:'resolved' as const,source2384c40Success:true as const,mutatedPointRaw:{x:p.x,y:height,z:p.z},nodeIndex,includeMask:65535 as const,excludedFrameMask:0 as const,secondaryMask:0 as const,worldY:0 as const,actorPositionCommitted:false as const};
}
/** Source-admitted frozen birth provider for BrowserArthurUltimate.groundedBirth.
 * Snapshot physical pose at actual child SpawnObject Enter, not cast time or
 * root350 arithmetic. No actor allocation/binding/collider/follow claim. */
export function nativeArthurUltimateFieldBirthPrepared(source:NativeArthurUltimateFieldSourcePose,a:NativeArthurUltimateFieldBirthAdmission,g:NativeArthurUltimateFieldGroundAdmission){
 const prepared=nativeArthurUltimateFieldPosePrepared(source,a),ground=nativeArthurUltimateFieldGroundPrepared(prepared.preGroundPositionRaw,g);if(ground.status==='unsupported')return ground;
 const result=nativeArthurUltimateFieldOnGroundResultPrepared(prepared,ground,{actualOriginal2384c40CalledWithMask65535:true,actualIntegerCell0OutputAndNoCallbackMutation:true});
 return{status:'resolved' as const,...result,preGroundPositionRaw:prepared.preGroundPositionRaw,nodeIndex:ground.nodeIndex,includeMask:65535 as const,directionNormalized:prepared.directionNormalized};
}
export{NATIVE_ARTHUR_ULTIMATE_FIELD_PARENT_LOOKUP_SOURCE}from'./native-arthur-ultimate-field-parent-lookup-profile';
