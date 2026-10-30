import {nativeDirectionDisplacementRaw} from './native-movement';
import {NATIVE_ACTOR_COLLISION_CONFIG_PROFILES} from './native-actor-collision-config-profile';
const profile={halfExtentsRaw:{x:1750,y:4000,z:1750},boundRaw:5656};
const source={installedTriggerKind:1,installedTargetKind:2,axisBasis:1000,projectionDivisor:1000000};
import {nativeOrdinarySpawnRaw} from './native-projectile-spawn';
export {NATIVE_HOU_YI_16930_GEOMETRY_SOURCE} from './native-hou-yi-16930-geometry-profile';
export interface NativePoint3DRaw {x:number;y:number;z:number}
export interface NativeHouYi16930FlightBoxInput {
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
function admit(v:NativeHouYi16930FlightBoxInput){
  for(const key of ['boxCenterRaw','sphereCenterRaw','rightAxisRaw','upAxisRaw','forwardAxisRaw','halfExtentsRaw'] as const)point(v[key],key);
  int(v.effectiveSphereRadiusRaw,'effectiveSphereRadiusRaw');int(v.boxBoundRaw,'boxBoundRaw');
  if(v.installedTriggerKind!==source.installedTriggerKind||v.installedTargetKind!==source.installedTargetKind)throw new RangeError('Currently installed Box kind1 and Sphere kind2 must be separately admitted');
  if(v.alreadyUpdatedGeometry!==true||v.initializedCommonFrame!==true)throw new RangeError('Already-updated initialized common-frame geometry required');
  for(const flag of[v.triggerShapeFlags,v.targetShapeFlags])if(!Number.isInteger(flag)||flag<0||flag>255||(flag&9)!==0)throw new RangeError('Dirty/update bit0 and optional-projection bit3 must be clear on both shapes');
  if((v.triggerShapeFlags&4)!==0)throw new RangeError('Ordinary box update bit2 must be clear');
  if(v.effectiveSphereRadiusRaw<0||v.boxBoundRaw!==profile.boundRaw||components.some(c=>v.halfExtentsRaw[c]!==profile.halfExtentsRaw[c]))throw new RangeError('Unchanged source16930 box dimensions/bound and nonnegative admitted radius required');
  if(v.upAxisRaw.x!==0||v.upAxisRaw.y!==1000||v.upAxisRaw.z!==0||v.rightAxisRaw.y!==0||v.forwardAxisRaw.y!==0)throw new RangeError('Ordinary CalcUpAxisfalse horizontal axes required');
  const axes=[v.rightAxisRaw,v.upAxisRaw,v.forwardAxisRaw];
  for(const a of axes){const norm=a.x*a.x+a.y*a.y+a.z*a.z;if(components.some(c=>Math.abs(a[c])>1000)||norm<998000||norm>1002000)throw new RangeError('Source approximately1000-normalized integer axes required');}
  for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)if(Math.abs(components.reduce((sum,c)=>sum+axes[a][c]*axes[b][c],0))>2000)throw new RangeError('Source approximately orthogonal box axes required');
}
function difference(a:number,b:number){return i32(BigInt(a)-BigInt(b));}
function squareDistance(a:NativePoint3DRaw,b:NativePoint3DRaw){return i64(components.reduce((sum,c)=>{const d=difference(a[c],b[c]);return sum+d*d;},0n));}
function closest(v:NativeHouYi16930FlightBoxInput):NativePoint3DRaw{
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
export function nativeHouYi16930FlightClosestPointPrepared(value:NativeHouYi16930FlightBoxInput){admit(value);return closest(value);}
/** Source16930 flight Box1/Sphere2 current-position 3D pair only, with separately admitted installed shapes.
 * This is not a hit scheduler, broadphase, sweep, target filter or a claim that configured ActorInfo shapes are installed. */
export function nativeHouYi16930FlightBoxSphere3DPrepared(value:NativeHouYi16930FlightBoxInput):boolean{
  admit(value);
  const radius=BigInt(value.effectiveSphereRadiusRaw),bound=i32(radius+BigInt(profile.boundRaw));
  if(squareDistance(value.boxCenterRaw,value.sphereCenterRaw)>i64(bound*bound))return false;
  return squareDistance(value.sphereCenterRaw,closest(value))<=i64(radius*radius);
}

export interface NativeHouYi16930SphereInput {
  burstCenterRaw:NativePoint3DRaw; sphereCenterRaw:NativePoint3DRaw;
  effectiveSphereRadiusRaw:number; installedTriggerKind:number; installedTargetKind:number;
  triggerShapeFlags:number; targetShapeFlags:number; alreadyUpdatedGeometry:boolean; initializedCommonFrame:boolean;
}
/** Source burst Sphere2 radius3500; no 2D fallback is selected by these authored events. */
export function nativeHouYi16930BurstSphereSphere3DPrepared(v:NativeHouYi16930SphereInput):boolean {
  point(v.burstCenterRaw,'burstCenterRaw');point(v.sphereCenterRaw,'sphereCenterRaw');int(v.effectiveSphereRadiusRaw,'radius');
  if(v.installedTriggerKind!==2||v.installedTargetKind!==2||v.effectiveSphereRadiusRaw<0||v.alreadyUpdatedGeometry!==true||v.initializedCommonFrame!==true)throw new RangeError('Clean current installed Sphere2 pair in a common frame required');
  for(const flag of[v.triggerShapeFlags,v.targetShapeFlags])if(!Number.isInteger(flag)||flag<0||flag>255||(flag&9)!==0)throw new RangeError('Dirty/projection flags unadmitted');
  const sum=i32(3500n+BigInt(v.effectiveSphereRadiusRaw));
  return squareDistance(v.burstCenterRaw,v.sphereCenterRaw)<=i64(sum*sum);
}
export interface NativeHouYi16930FlightPoseGuards {
  actualCurrentActionActor2PhysicalPose:true; unchangedSourceBoxAndNonmutatingPostUpdate:true;
  ordinaryCalcUpAxisFalseAndUpY1000:true; initializedCommonFrameZero:true;
  /** Source238565c either returns false (uses affine fallback) or returns this exact same point in frame0. */
  centerFrameProvider:'returnedFalseAffineFallback'|'returnedTrueUnchangedFrameZero';
}
/** Whole ordinary Box update's selected pose leaf. Center normalizes flat F, axes retain raw F. */
export function nativeHouYi16930FlightPosePrepared(position:NativePoint3DRaw,forward:NativePoint3DRaw,g:NativeHouYi16930FlightPoseGuards) {
  point(position,'position');point(forward,'forward');
  if(g.actualCurrentActionActor2PhysicalPose!==true||g.unchangedSourceBoxAndNonmutatingPostUpdate!==true||g.ordinaryCalcUpAxisFalseAndUpY1000!==true||g.initializedCommonFrameZero!==true||!['returnedFalseAffineFallback','returnedTrueUnchangedFrameZero'].includes(g.centerFrameProvider))throw new RangeError('Unadmitted source Box update provider');
  const normalized=nativeDirectionDisplacementRaw({x:forward.x,y:0,z:forward.z},1000);
  const boxCenterRaw=nativeOrdinarySpawnRaw(position,normalized,{x:0,y:0,z:-500},false).position;
  const result={boxCenterRaw,rightAxisRaw:{x:forward.z,y:0,z:(-forward.x)|0},upAxisRaw:{x:0,y:1000,z:0},forwardAxisRaw:{...forward},halfExtentsRaw:{...profile.halfExtentsRaw},boxBoundRaw:5656};
  // This exported ordinary subset requires usable horizontal near-unit axes; no tilted/zero shape claim.
  admit({...result,sphereCenterRaw:boxCenterRaw,effectiveSphereRadiusRaw:0,installedTriggerKind:1,installedTargetKind:2,triggerShapeFlags:0,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true});
  return result;
}
/** Actual actor2 snapshot at conditional burst Enter; never a query-time follow operation. */
export function nativeHouYi16930BurstBirthPrepared(position:NativePoint3DRaw,forward:NativePoint3DRaw,g:{actualActionActor2PhysicalPoseAtConditionalEnter:true;ordinaryObjectSpace2AndNoContext1eaOverride:true;onGroundFalseAndInitializedCommonFrameZero:true}) {
  if(g.actualActionActor2PhysicalPoseAtConditionalEnter!==true||g.ordinaryObjectSpace2AndNoContext1eaOverride!==true||g.onGroundFalseAndInitializedCommonFrameZero!==true)throw new RangeError('Unadmitted source burst birth');
  point(position,'position');point(forward,'forward');return nativeOrdinarySpawnRaw(position,forward,{x:0,y:1200,z:0},false).position;
}
export type NativeHouYi16930TargetProfile={family:'hero';cfgId:142|166|169}|{family:'minion';profileKey:keyof typeof NATIVE_ACTOR_COLLISION_CONFIG_PROFILES.minions};
/** Explicit prepared policy: install unchanged configured size.x as Sphere2. This does not prove native installation. */
export function nativeHouYi16930ConfiguredTargetSpherePrepared(identity:NativeHouYi16930TargetProfile,physicalPosition:NativePoint3DRaw,g:{chosenInstalledSphere2WithUnchangedConfiguredSizeXRadius:true;cleanNoRatioGrowthOrReplacement:true;actualCurrentPhysicalPoseAndInitializedCommonFrameZero:true}) {
  point(physicalPosition,'physicalPosition');
  if(g.chosenInstalledSphere2WithUnchangedConfiguredSizeXRadius!==true||g.cleanNoRatioGrowthOrReplacement!==true||g.actualCurrentPhysicalPoseAndInitializedCommonFrameZero!==true)throw new RangeError('Explicit configured sphere browser policy required');
  const p=identity.family==='hero'?NATIVE_ACTOR_COLLISION_CONFIG_PROFILES.heroes[identity.cfgId]:identity.family==='minion'?NATIVE_ACTOR_COLLISION_CONFIG_PROFILES.minions[identity.profileKey]:undefined;
  if(!p||p.centerRaw[0]!==0||p.centerRaw[2]!==0)throw new RangeError('Unknown source profile or unsupported horizontal local center');
  return {sphereCenterRaw:{x:physicalPosition.x,y:Number(i32(BigInt(physicalPosition.y)+BigInt(p.centerRaw[1]))),z:physicalPosition.z},effectiveSphereRadiusRaw:p.browserRadiusRaw,installedTargetKind:2 as const,targetShapeFlags:0,alreadyUpdatedGeometry:true,initializedCommonFrame:true};
}
