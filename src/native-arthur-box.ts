import {NATIVE_ARTHUR_BOX_SOURCE as source,NATIVE_ARTHUR_QUERY_BOXES} from './native-arthur-box-profile';
import {nativeOrdinarySpawnRaw} from './native-projectile-spawn';
export {NATIVE_ARTHUR_BOX_SOURCE,NATIVE_ARTHUR_QUERY_BOXES} from './native-arthur-box-profile';
export type NativeArthurQueryBoxBranch=keyof typeof NATIVE_ARTHUR_QUERY_BOXES;
export interface NativePoint3DRaw {x:number;y:number;z:number}
export interface NativeArthurBoxSphere3DInput {
  boxCenterRaw: NativePoint3DRaw;
  sphereCenterRaw: NativePoint3DRaw;
  rightAxisRaw: NativePoint3DRaw;
  upAxisRaw: NativePoint3DRaw;
  forwardAxisRaw: NativePoint3DRaw;
  halfExtentsRaw: NativePoint3DRaw;
  boxBoundRaw: number;
  effectiveSphereRadiusRaw: number;
  /** These are installed runtime shape kinds; AGE event type0 and ActorInfo/configuration enums are different. */
  installedTriggerKind: number;
  installedTargetKind: number;
  triggerShapeFlags: number;
  targetShapeFlags: number;
  alreadyUpdatedGeometry: boolean;
  initializedCommonFrame: boolean;
}
const i32=(n:bigint)=>BigInt.asIntN(32,n),i64=(n:bigint)=>BigInt.asIntN(64,n);
const components=['x','y','z'] as const;
function int(value:number,name:string){if(!Number.isInteger(value)||value < -2147483648||value > 2147483647)throw new RangeError(`${name} must be signed32 integer`);return value;}
function point(p:NativePoint3DRaw,name:string){for(const c of components)int(p[c],`${name}.${c}`);}
function admit(branch:NativeArthurQueryBoxBranch,v:NativeArthurBoxSphere3DInput){
  const profile=NATIVE_ARTHUR_QUERY_BOXES[branch];if(!profile)throw new RangeError('Unknown source Arthur query box');
  for(const key of ['boxCenterRaw','sphereCenterRaw','rightAxisRaw','upAxisRaw','forwardAxisRaw','halfExtentsRaw'] as const)point(v[key],key);
  int(v.effectiveSphereRadiusRaw,'effectiveSphereRadiusRaw');int(v.boxBoundRaw,'boxBoundRaw');
  if(v.installedTriggerKind!==source.installedTriggerKind||v.installedTargetKind!==source.installedTargetKind)throw new RangeError('Currently installed Box kind1 and Sphere kind2 must be separately admitted');
  if(v.alreadyUpdatedGeometry!==true||v.initializedCommonFrame!==true)throw new RangeError('Already-updated initialized common-frame geometry required');
  for(const flag of[v.triggerShapeFlags,v.targetShapeFlags])if(!Number.isInteger(flag)||flag<0||flag>255||(flag&9)!==0)throw new RangeError('Dirty/update bit0 and optional-projection bit3 must be clear on both shapes');
  if((v.triggerShapeFlags&4)!==0)throw new RangeError('Ordinary box update bit2 must be clear');
  if(v.effectiveSphereRadiusRaw<0||v.boxBoundRaw!==profile.boundRaw||components.some(c=>v.halfExtentsRaw[c]!==profile.halfExtentsRaw[c]))throw new RangeError('Unchanged selected Arthur box dimensions/bound and nonnegative admitted radius required');
  if(v.upAxisRaw.x!==0||v.upAxisRaw.y!==1000||v.upAxisRaw.z!==0||v.rightAxisRaw.y!==0||v.forwardAxisRaw.y!==0)throw new RangeError('Ordinary CalcUpAxisfalse horizontal axes required');
  const axes=[v.rightAxisRaw,v.upAxisRaw,v.forwardAxisRaw];
  for(const a of axes){const norm=a.x*a.x+a.y*a.y+a.z*a.z;if(components.some(c=>Math.abs(a[c])>1000)||norm<998000||norm>1002000)throw new RangeError('Source approximately1000-normalized integer axes required');}
  for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)if(Math.abs(components.reduce((sum,c)=>sum+axes[a][c]*axes[b][c],0))>2000)throw new RangeError('Source approximately orthogonal box axes required');
}
function difference(a:number,b:number){return i32(BigInt(a)-BigInt(b));}
function squareDistance(a:NativePoint3DRaw,b:NativePoint3DRaw){return i64(components.reduce((sum,c)=>{const d=difference(a[c],b[c]);return sum+d*d;},0n));}
function closest(v:NativeArthurBoxSphere3DInput):NativePoint3DRaw{
  const delta=components.map(c=>difference(v.sphereCenterRaw[c],v.boxCenterRaw[c]));
  const projections=[v.rightAxisRaw,v.upAxisRaw,v.forwardAxisRaw].map((axis,index)=>{
    const dot=i32(components.reduce((sum,c,n)=>sum+BigInt(axis[c])*delta[n],0n));
    const limit=BigInt(v.halfExtentsRaw[components[index]]*source.axisBasis);
    return {axis,dot:dot>limit?limit:dot < -limit?-limit:dot};
  });
  const result={x:0,y:0,z:0};
  for(const c of components){
    let coordinate=BigInt(v.boxCenterRaw[c]);
    for(const {axis,dot}of projections){const product=BigInt(axis[c])*dot;coordinate+=(product+(product<0n?-500000n:500000n))/BigInt(source.projectionDivisor);}
    result[c]=Number(i32(coordinate));
  }
  return result;
}
/** Full XYZ native current-position closest point; no frame conversion, axis normalization or shape installation. */
export function nativeArthurBoxClosestPoint3DPrepared(branch:NativeArthurQueryBoxBranch,value:NativeArthurBoxSphere3DInput){admit(branch,value);return closest(value);}
/** Selected source Arthur Box1/Sphere2 current-position 3D pair only, with separately admitted installed shapes.
 * This is not a hit scheduler, broadphase, sweep, target filter or a claim that configured ActorInfo shapes are installed. */
export function nativeArthurBoxSphere3DPrepared(branch:NativeArthurQueryBoxBranch,value:NativeArthurBoxSphere3DInput):boolean{
  admit(branch,value);const profile=NATIVE_ARTHUR_QUERY_BOXES[branch];
  const radius=BigInt(value.effectiveSphereRadiusRaw),bound=i32(radius+BigInt(profile.boundRaw));
  if(squareDistance(value.boxCenterRaw,value.sphereCenterRaw)>i64(bound*bound))return false;
  return squareDistance(value.sphereCenterRaw,closest(value))<=i64(radius*radius);
}

/** Snapshot birth only. No post-birth following or collider update is implied. */
export function nativeArthurQueryBirthPrepared(branch:NativeArthurQueryBoxBranch,actor0PositionRaw:NativePoint3DRaw,actor0ForwardRaw:NativePoint3DRaw,g:{selectedOriginalBranchAndDefaults:true;actualActionActor0PhysicalPoseAtEnter:true;ordinaryObjectSpace0AndNoContext1eaOverride:true;integerCommonCellZero:true}){
 const p=NATIVE_ARTHUR_QUERY_BOXES[branch];if(!p||g.selectedOriginalBranchAndDefaults!==true||g.actualActionActor0PhysicalPoseAtEnter!==true||g.ordinaryObjectSpace0AndNoContext1eaOverride!==true||g.integerCommonCellZero!==true)throw new RangeError('Unadmitted Arthur spawn input');
 point(actor0PositionRaw,'actor0PositionRaw');point(actor0ForwardRaw,'actor0ForwardRaw');
 return nativeOrdinarySpawnRaw(actor0PositionRaw,actor0ForwardRaw,p.birthTranslationRaw,false).position;
}
