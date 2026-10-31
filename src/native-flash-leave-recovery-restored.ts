import type {NativeRawInt3} from './native-navigation-wall-kernels';
import {nativeArthurFiveMapCoreProjection,type NativeArthurFiveMapCoreAdmission} from './native-arthur-five-map-core';
const round=(n:bigint,d:bigint)=>d===0n?0n:(n+(n<0n?-d/2n:d/2n))/d;
function root(n:bigint){let a=n,b=(n+1n)/2n;while(b<a){a=b;b=(b+n/b)/2n;}return a;}
function norm(v:NativeRawInt3,length:number):NativeRawInt3{const a=v.map(n=>BigInt(n)*128n),s=a.reduce((n,v)=>n+v*v,0n);if(!s)return[...v];const m=root(s);return a.map(n=>Number(BigInt.asIntN(32,round(n*BigInt(length),m))))as unknown as NativeRawInt3;}
const add=(a:NativeRawInt3,b:NativeRawInt3,sign=1)=>a.map((n,j)=>(n+sign*b[j])|0)as unknown as NativeRawInt3;
/**Internal source arithmetic shared with the earlier conditional experiment. */
function resolveWithRestoredRadii(input:{completed:boolean;current:NativeRawInt3;initial:NativeRawInt3;direction:NativeRawInt3;radiusA:number;radiusB:number},geometry:NativeArthurFiveMapCoreAdmission){
 if([...input.current,...input.initial,...input.direction,input.radiusA,input.radiusB].some(n=>!Number.isInteger(n)||Math.abs(n)>100000))throw new RangeError('Bounded signed32 recovery input required');
 if(input.radiusA<1||input.radiusB<1||input.radiusA>30000||input.radiusB>30000)return{status:'unsupported'as const,reason:'outside-conditional-leave-recovery-domain'};
 const probes:{candidate:NativeRawInt3;radius:number;trial:NativeRawInt3;center:NativeRawInt3}[]=[];
 let positionRaw:NativeRawInt3=[...input.current],success=false;
 function attempt(candidate:NativeRawInt3,radius:number){
  const d=add(candidate,input.current,-1),xz=BigInt(d[0])*BigInt(d[0])+BigInt(d[2])*BigInt(d[2]);
  const center=xz<BigInt(radius)*BigInt(radius)?candidate:add(input.current,norm(d,radius));
  const back=add(input.current,center,-1),distance=Number(root(BigInt(back[0])*BigInt(back[0])+BigInt(back[2])*BigInt(back[2])));
  //237f7e4, source table91 rows928/929:4000basispoints,2000cap.
  const extension=Math.min(Math.trunc(Math.imul(distance,4000)/10000),2000);
  const trial=add(center,norm(back,distance+extension));
  probes.push({candidate:[...candidate],radius,trial,center:[...center]});
  const r=nativeArthurFiveMapCoreProjection({trial,center},geometry);
  if(r.status==='unsupported')return r;
  positionRaw=r.positionRaw;success=r.success;return r;
 }
 for(const radius of[input.radiusA,input.radiusB]){
  const candidate=input.completed?add(input.current,norm(input.direction,radius),-1):input.initial;
  const r=attempt(candidate,radius);if(r.status==='unsupported')return r;if(success)return{status:'resolved'as const,success,positionRaw,probes,radiiSource:'restored-reference-1031'as const,actorPositionCommitted:false as const};
 }
 if(input.completed||input.direction.some(n=>n!==0)){
  //Original rational angle2827440/1800000 selects frozen trig index1024:
  //sine10000,cosine0. It probes the perpendicular direction, then its negative.
  const rotated:NativeRawInt3=[input.direction[2],0,(-input.direction[0])|0],offset=norm(norm(rotated,1000),input.radiusA);
  for(const sign of[1,-1]){const r=attempt(add(input.current,offset,sign),input.radiusA);if(r.status==='unsupported')return r;if(success)break;}
 }
 return{status:'resolved'as const,success,positionRaw,probes,radiiSource:'restored-reference-1031'as const,actorPositionCommitted:false as const};
}

export interface NativeFlashLeaveRecoveryFrozenAdmission {
 restoredReferenceRadiusCells10000_30000:true;
 initializedPhysicsRows928_929And1407_1408:true;
 unchangedSourceRecoveryAbiAndFrozenGeometry:true;
}
export const NATIVE_FLASH_LEAVE_RECOVERY_RESTORED_PROFILE={radiusA:10000,radiusB:30000,extensionRatio:4000,extensionCap:2000,restoredSnapshotOnly:true}as const;
/**Original invalid-point Leave recovery under the explicitly selected restored
 * reference profile. This does not assert a newly observed native Flash cast. */
export function nativeFlashLeaveRecoveryFrozenProfile(input:{completed:boolean;current:NativeRawInt3;initial:NativeRawInt3;direction:NativeRawInt3},geometry:NativeArthurFiveMapCoreAdmission,admission:NativeFlashLeaveRecoveryFrozenAdmission){
 for(const key of ['restoredReferenceRadiusCells10000_30000','initializedPhysicsRows928_929And1407_1408','unchangedSourceRecoveryAbiAndFrozenGeometry']as const)if(admission[key]!==true)throw new RangeError(`Unproved Leave recovery ${key}`);
 const result=resolveWithRestoredRadii({...input,radiusA:10000,radiusB:30000},geometry);
 return{...result,restoredProfileOnly:true as const,actualNativeFlashCastObserved:false as const};
}
