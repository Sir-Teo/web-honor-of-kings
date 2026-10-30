import {nativeOrdinarySpawnRaw} from './native-projectile-spawn';
import {nativeDirectionDisplacementRaw,nativeFloorSquareRoot64,type NativeRawPoint} from './native-movement';

const w=(n:bigint)=>Number(BigInt.asIntN(32,n)),x=(n:bigint)=>BigInt.asIntN(64,n);
function integer(n:number){if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 geometry required');return n;}
function point(p:NativeRawPoint){for(const k of ['x','y','z']as const)integer(p[k]);}
function roundSource(n:bigint,d:bigint){n=x(n);return w(x(n+((n^d)>>62n|1n)*(d/2n))/d);}
/** Source Sector update3890a08, selected200/rotation0. Exact angle-index1137
 * current LUT row is sin9850/cos−1725 over10000, then integer normalization1000.
 * It deliberately retains the native angle quantization; this is not a circle. */
export function nativeHouYiS1SectorBoundaries(forwardRaw:NativeRawPoint){
 point(forwardRaw);const n=BigInt(forwardRaw.x)**2n+BigInt(forwardRaw.z)**2n;
 if(forwardRaw.y!==0||n<980000n||n>1020000n)throw new RangeError('Prepared horizontal approximately1000-basis forward required');
 const fx=BigInt(forwardRaw.x),fz=BigInt(forwardRaw.z),den=100000000n,sin=98500000n,cos=-17250000n;
 const a={x:roundSource(sin*fz+cos*fx,den),y:0,z:roundSource(-sin*fx+cos*fz,den)};
 const b={x:roundSource(-sin*fz+cos*fx,den),y:0,z:roundSource(sin*fx+cos*fz,den)};
 return {boundary98:nativeDirectionDisplacementRaw(a,1000),boundaryA8:nativeDirectionDisplacementRaw(b,1000)};
}
function horizontalSquared(a:NativeRawPoint,b:NativeRawPoint){const dx=BigInt((a.x-b.x)|0),dz=BigInt((a.z-b.z)|0);return x(dx*dx+dz*dz);}
function cross(p:NativeRawPoint,c:NativeRawPoint,b:NativeRawPoint){return (Math.imul((p.z-c.z)|0,b.x)+Math.imul((c.x-p.x)|0,b.z))|0;}
function closestOnBoundary(p:NativeRawPoint,c:NativeRawPoint,b:NativeRawPoint,radius:number):NativeRawPoint{
 const dx=BigInt((p.x-c.x)|0),dz=BigInt((p.z-c.z)|0);let dot=x(BigInt(b.x)*dx+BigInt(b.z)*dz),max=BigInt(radius)*1000n;
 if(dot>max)dot=max;if(dot<0n)dot=0n;
 const component=(axis:number,center:number)=>{const product=x(dot*BigInt(axis)),rounded=x(product+((product>>62n)|1n)*500000n);return w(BigInt(center)+rounded/1000000n);};
 return {x:component(b.x,c.x),y:c.y,z:component(b.z,c.z)};
}
export interface NativeHouYiS1SectorSphereInput {
 sectorCenterRaw:NativeRawPoint;targetSphereCenterRaw:NativeRawPoint;forwardRaw:NativeRawPoint;
 effectiveSectorRadiusRaw:8000;effectiveSphereRadiusRaw:number;
 installedTriggerKind:3;installedTargetKind:2;triggerShapeFlags:number;targetShapeFlags:number;
 alreadyUpdatedGeometry:true;initializedCommonFrame:true;
 sourceDegreeRaw:200;sourceInnerRadiusRaw:0;sourceHeightRaw:10000;sourceRotationRaw:0;
}
/** Exact selected already-updated Sector3/Sphere2 3D predicate388e760. The
 * ordinary A4 extra-query Duration template defaults bApplyIntersects2D=false.
 * No shape installation, numeric-ratio policy, target filtering or hit history. */
export function nativeHouYiS1SectorSphere3D(v:NativeHouYiS1SectorSphereInput){
 for(const p of[v.sectorCenterRaw,v.targetSphereCenterRaw,v.forwardRaw])point(p);
 const radius=integer(v.effectiveSphereRadiusRaw);
 if(radius<0||v.effectiveSectorRadiusRaw!==8000||v.installedTriggerKind!==3||v.installedTargetKind!==2||!v.alreadyUpdatedGeometry||!v.initializedCommonFrame||v.sourceDegreeRaw!==200||v.sourceInnerRadiusRaw!==0||v.sourceHeightRaw!==10000||v.sourceRotationRaw!==0)throw new RangeError('Selected updated source Sector200/Sphere common-frame geometry required');
 for(const f of[v.triggerShapeFlags,v.targetShapeFlags])if(!Number.isInteger(f)||f<0||f>255||(f&9)!==0)throw new RangeError('Dirty/projection shape branch is not admitted');
 const c=v.sectorCenterRaw,p=v.targetSphereCenterRaw,b=nativeHouYiS1SectorBoundaries(v.forwardRaw);
 const bottom=(c.y-5000)|0,top=(c.y+5000)|0;
 if(((p.y+radius)|0)<=bottom||((p.y-radius)|0)>=top)return false;
 let radialRadius=radius;
 if(p.y<bottom||p.y>top){const offset=p.y<bottom?(bottom-p.y)|0:(p.y-top)|0;
  radialRadius=w(nativeFloorSquareRoot64(BigInt((Math.imul(radius,radius)-Math.imul(offset,offset))|0)));
 }
 const outer=(v.effectiveSectorRadiusRaw+radialRadius)|0,inner=Math.max((-radialRadius)|0,0),d=horizontalSquared(c,p);
 if(d>=BigInt(outer)**2n||d<BigInt(inner)**2n)return false;
 const edgeRadiusSquared=BigInt(Math.imul(radius,radius));
 for(const axis of[b.boundaryA8,b.boundary98])if(horizontalSquared(closestOnBoundary(p,c,axis,v.effectiveSectorRadiusRaw),p)<=edgeRadiusSquared)return true;
 return cross(p,c,b.boundaryA8)<=0||cross(p,c,b.boundary98)>=0;
}

/** Valid objectSpaceId0 parent branch snapshots physical pose at event enter.
 * Source direction reference does not replace forward on this parent branch.
 * No later actor hierarchy/follow-parent update is inferred. */
export function nativeHouYiS1ExtraBirthPrepared(parentPositionRaw:NativeRawPoint,parentForwardRaw:NativeRawPoint,a:{actualActor0PrimaryPhysicalPoseAtEnter:true;ordinaryContextOverride1eaFalseAndCellZero:true;unchangedSourceParentAndObjectSpace0:true}){
 if(a.actualActor0PrimaryPhysicalPoseAtEnter!==true||a.ordinaryContextOverride1eaFalseAndCellZero!==true||a.unchangedSourceParentAndObjectSpace0!==true)throw new RangeError('Admitted native parent-at-enter source branch required');point(parentPositionRaw);point(parentForwardRaw);const birth=nativeOrdinarySpawnRaw(parentPositionRaw,parentForwardRaw,{x:0,y:0,z:-250},false);return{positionRaw:birth.position,forwardRaw:{...parentForwardRaw},laterFollowParentAdmitted:false as const};
}
