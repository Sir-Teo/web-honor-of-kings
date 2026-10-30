import {NATIVE_PROJECTILE_COLLISION_3D_SOURCE as source} from './native-projectile-collision-3d-profile';
export interface NativePoint3DRaw {x:number;y:number;z:number}
export interface NativeAngelaS1BoxSphere3DInput {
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
function admit(v:NativeAngelaS1BoxSphere3DInput){
  for(const key of ['boxCenterRaw','sphereCenterRaw','rightAxisRaw','upAxisRaw','forwardAxisRaw','halfExtentsRaw'] as const)point(v[key],key);
  int(v.effectiveSphereRadiusRaw,'effectiveSphereRadiusRaw');int(v.boxBoundRaw,'boxBoundRaw');
  if(v.installedTriggerKind!==source.installedTriggerKind||v.installedTargetKind!==source.installedTargetKind)throw new RangeError('Currently installed Box kind1 and Sphere kind2 must be separately admitted');
  if(!v.alreadyUpdatedGeometry||!v.initializedCommonFrame)throw new RangeError('Already-updated initialized common-frame geometry required');
  for(const flag of[v.triggerShapeFlags,v.targetShapeFlags])if(!Number.isInteger(flag)||flag<0||flag>255||(flag&9)!==0)throw new RangeError('Dirty/update bit0 and optional-projection bit3 must be clear on both shapes');
  if(v.effectiveSphereRadiusRaw<0||v.boxBoundRaw!==source.ordinaryBoundRaw||components.some(c=>v.halfExtentsRaw[c]!==source.halfExtentsRaw[c]))throw new RangeError('Unchanged selected S1 box dimensions/bound and nonnegative admitted radius required');
  const axes=[v.rightAxisRaw,v.upAxisRaw,v.forwardAxisRaw];
  for(const a of axes){const norm=a.x*a.x+a.y*a.y+a.z*a.z;if(components.some(c=>Math.abs(a[c])>1000)||norm<998000||norm>1002000)throw new RangeError('Source approximately1000-normalized integer axes required');}
  for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)if(Math.abs(components.reduce((sum,c)=>sum+axes[a][c]*axes[b][c],0))>2000)throw new RangeError('Source approximately orthogonal box axes required');
}
function difference(a:number,b:number){return i32(BigInt(a)-BigInt(b));}
function squareDistance(a:NativePoint3DRaw,b:NativePoint3DRaw){return i64(components.reduce((sum,c)=>{const d=difference(a[c],b[c]);return sum+d*d;},0n));}
function closest(v:NativeAngelaS1BoxSphere3DInput):NativePoint3DRaw{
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
export function nativeAngelaS1BoxClosestPoint3D(value:NativeAngelaS1BoxSphere3DInput){admit(value);return closest(value);}
/** Selected supported3D pair only. Call after failed2D in the ordinary native caller, with separately admitted installed shapes.
 * This is not a hit scheduler, broadphase, sweep, target filter or a claim that configured ActorInfo shapes are installed. */
export function nativeAngelaS1BoxSphere3D(value:NativeAngelaS1BoxSphere3DInput):boolean{
  admit(value);
  const radius=BigInt(value.effectiveSphereRadiusRaw),bound=i32(radius+BigInt(source.ordinaryBoundRaw));
  if(squareDistance(value.boxCenterRaw,value.sphereCenterRaw)>i64(bound*bound))return false;
  return squareDistance(value.sphereCenterRaw,closest(value))<=i64(radius*radius);
}
