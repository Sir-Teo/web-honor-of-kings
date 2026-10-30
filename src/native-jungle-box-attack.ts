import {NATIVE_JUNGLE_BOX_ATTACKS} from './native-jungle-box-attack-profile';
export {NATIVE_JUNGLE_BOX_ATTACK_SOURCE,NATIVE_JUNGLE_BOX_ATTACKS} from './native-jungle-box-attack-profile';
const source={installedTriggerKind:1,installedTargetKind:2,axisBasis:1000,projectionDivisor:1000000}as const;
export type NativeJungleBoxAttackSkill=20610|20630|20631|20632|20640;
export interface NativePoint3DRaw {x:number;y:number;z:number}
export interface NativeJungleBoxSphere3DInput {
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
function admit(branch:NativeJungleBoxAttackSkill,v:NativeJungleBoxSphere3DInput){
  const profile=NATIVE_JUNGLE_BOX_ATTACKS[branch];if(!profile)throw new RangeError('Unknown source jungle query box');
  for(const key of ['boxCenterRaw','sphereCenterRaw','rightAxisRaw','upAxisRaw','forwardAxisRaw','halfExtentsRaw'] as const)point(v[key],key);
  int(v.effectiveSphereRadiusRaw,'effectiveSphereRadiusRaw');int(v.boxBoundRaw,'boxBoundRaw');
  if(v.installedTriggerKind!==source.installedTriggerKind||v.installedTargetKind!==source.installedTargetKind)throw new RangeError('Currently installed Box kind1 and Sphere kind2 must be separately admitted');
  if(v.alreadyUpdatedGeometry!==true||v.initializedCommonFrame!==true)throw new RangeError('Already-updated initialized common-frame geometry required');
  for(const flag of[v.triggerShapeFlags,v.targetShapeFlags])if(!Number.isInteger(flag)||flag<0||flag>255||(flag&9)!==0)throw new RangeError('Dirty/update bit0 and optional-projection bit3 must be clear on both shapes');
  if((v.triggerShapeFlags&4)!==0)throw new RangeError('Ordinary box update bit2 must be clear');
  if(v.effectiveSphereRadiusRaw<0||v.boxBoundRaw!==profile.boundRaw||components.some(c=>v.halfExtentsRaw[c]!==profile.halfExtentsRaw[c]))throw new RangeError('Unchanged selected jungle box dimensions/bound and nonnegative admitted radius required');
  if(v.upAxisRaw.x!==0||v.upAxisRaw.y!==1000||v.upAxisRaw.z!==0||v.rightAxisRaw.y!==0||v.forwardAxisRaw.y!==0)throw new RangeError('Ordinary CalcUpAxisfalse horizontal axes required');
  const axes=[v.rightAxisRaw,v.upAxisRaw,v.forwardAxisRaw];
  for(const a of axes){const norm=a.x*a.x+a.y*a.y+a.z*a.z;if(components.some(c=>Math.abs(a[c])>1000)||norm<998000||norm>1002000)throw new RangeError('Source approximately1000-normalized integer axes required');}
  for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)if(Math.abs(components.reduce((sum,c)=>sum+axes[a][c]*axes[b][c],0))>2000)throw new RangeError('Source approximately orthogonal box axes required');
}
function difference(a:number,b:number){return i32(BigInt(a)-BigInt(b));}
function squareDistance(a:NativePoint3DRaw,b:NativePoint3DRaw){return i64(components.reduce((sum,c)=>{const d=difference(a[c],b[c]);return sum+d*d;},0n));}
function closest(v:NativeJungleBoxSphere3DInput):NativePoint3DRaw{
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
export function nativeJungleBoxClosestPoint3DPrepared(branch:NativeJungleBoxAttackSkill,value:NativeJungleBoxSphere3DInput){admit(branch,value);return closest(value);}
/** Selected source jungle Box1/Sphere2 current-position 3D pair only, with separately admitted installed shapes.
 * This is not a hit scheduler, broadphase, sweep, target filter or a claim that configured ActorInfo shapes are installed. */
export function nativeJungleBoxSphere3DPrepared(branch:NativeJungleBoxAttackSkill,value:NativeJungleBoxSphere3DInput):boolean{
  admit(branch,value);const profile=NATIVE_JUNGLE_BOX_ATTACKS[branch];
  const radius=BigInt(value.effectiveSphereRadiusRaw),bound=i32(radius+BigInt(profile.boundRaw));
  if(squareDistance(value.boxCenterRaw,value.sphereCenterRaw)>i64(bound*bound))return false;
  return squareDistance(value.sphereCenterRaw,closest(value))<=i64(radius*radius);
}


export interface NativeJungleBoxAttackAdmission{
 originalAcceptedRootAndUnmodifiedContext:true;
 actualSourceScaledIntegerActionClock:true;
 noInterruptionOrReentrantTrackMutation:true;
 originalDurationAndQueryDefaults:true;
 entryExitQueryDispatchHandledSeparately:true;
}
function admission(a:NativeJungleBoxAttackAdmission){for(const k of ['originalAcceptedRootAndUnmodifiedContext','actualSourceScaledIntegerActionClock','noInterruptionOrReentrantTrackMutation','originalDurationAndQueryDefaults','entryExitQueryDispatchHandledSeparately']as const)if(a[k]!==true)throw new RangeError(`Unadmitted jungle attack ${k}`);}
function selected(skillId:NativeJungleBoxAttackSkill){const p=NATIVE_JUNGLE_BOX_ATTACKS[skillId];if(!p)throw new RangeError('Unsupported ordinary box attack root');return p;}
export interface NativeJungleBoxAttackState {skillId:NativeJungleBoxAttackSkill;lastActionMs:number;objectEntered:boolean;objectLeft:boolean;shapeTickFired:boolean;queryEntered:boolean;queryLeft:boolean;querySpent:boolean;}
export function createNativeJungleBoxAttackPrepared(skillId:NativeJungleBoxAttackSkill,a:NativeJungleBoxAttackAdmission):NativeJungleBoxAttackState{admission(a);selected(skillId);return{skillId,lastActionMs:0,objectEntered:false,objectLeft:false,shapeTickFired:false,queryEntered:false,queryLeft:false,querySpent:false};}
/** Callback requests in authored object→shape→query order. They are not successful allocation/hit/HP.
 * Only one worker fits the selected300ms window with fixed500ms interval. */
export function advanceNativeJungleBoxAttackPrepared(previous:NativeJungleBoxAttackState,actionMs:number,componentEligible:boolean,a:NativeJungleBoxAttackAdmission){
 admission(a);const p=selected(previous.skillId);int(previous.lastActionMs,'previous.lastActionMs');int(actionMs,'actionMs');if(actionMs<previous.lastActionMs||actionMs<0||actionMs>p.declaredDurationMs||typeof componentEligible!=='boolean')throw new RangeError('Monotonic effective action clock within declared root required');
 const state={...previous,lastActionMs:actionMs};for(const k of ['objectEntered','objectLeft','shapeTickFired','queryEntered','queryLeft','querySpent']as const)if(typeof state[k]!=='boolean')throw new RangeError('Invalid attack track state');
 if((state.objectLeft&&!state.objectEntered)||(state.shapeTickFired&&!state.objectEntered)||(state.queryEntered&&!state.objectEntered)||(state.queryLeft&&!state.queryEntered)||(state.querySpent&&!state.queryEntered))throw new RangeError('Incoherent source track state');
 if(previous.lastActionMs<0||previous.lastActionMs>p.declaredDurationMs||previous.objectEntered!==(previous.lastActionMs>p.objectWindowMs[0])||previous.objectLeft!==(previous.lastActionMs>p.objectWindowMs[1])||previous.shapeTickFired!==previous.objectEntered||previous.queryEntered!==(previous.lastActionMs>p.queryWindowMs[0])||previous.queryLeft!==(previous.lastActionMs>p.queryWindowMs[1]))throw new RangeError('Incoherent prior action clock and track state');
 const objectEnter=!state.objectEntered&&actionMs>p.objectWindowMs[0];if(objectEnter)state.objectEntered=true;
 const objectLeave=state.objectEntered&&!state.objectLeft&&actionMs>p.objectWindowMs[1];if(objectLeave)state.objectLeft=true;
 const shapeTick=!state.shapeTickFired&&actionMs>p.objectWindowMs[0];if(shapeTick)state.shapeTickFired=true;
 const queryEnter=!state.queryEntered&&actionMs>p.queryWindowMs[0];if(queryEnter)state.queryEntered=true;
 const queryLeave=state.queryEntered&&!state.queryLeft&&actionMs>p.queryWindowMs[1];if(queryLeave)state.queryLeft=true;
 const queryNormal=state.queryEntered&&!state.queryLeft&&actionMs<=p.queryWindowMs[1];const queryWorker=queryNormal&&componentEligible&&!state.querySpent;if(queryWorker)state.querySpent=true;
 return{state,objectEnter,objectLeave,shapeTick,queryEnter,queryLeave,queryWorker,combineId:queryWorker?p.combineId:undefined};
}
/** Selected original HURT record only; caller admits child conditions and native snapshot.
 * Output precedes armor, hooks, shielding, cancellation and final HP application. */
export function nativeJungleBoxAttackAmountPrepared(skillId:NativeJungleBoxAttackSkill,sourceFunctionIndex:0|1,physicalAttackSnapshot:number,g:{actualSelectedConditionalFunction:true;originalSnapshotAndSingleOverlay:true;normalSelector0NoOptionalTermsOrHooks:true}){
 selected(skillId);if(g.actualSelectedConditionalFunction!==true||g.originalSnapshotAndSingleOverlay!==true||g.normalSelector0NoOptionalTermsOrHooks!==true||![0,1].includes(sourceFunctionIndex)||int(physicalAttackSnapshot,'physicalAttackSnapshot')<0)throw new RangeError('Admitted original source record and nonnegative effective AD required');
 const coefficient=sourceFunctionIndex===0?10000:7500;return{rawBeforeModifiers:Number(BigInt(physicalAttackSnapshot)*BigInt(coefficient)/10000n),coefficient,damageCommitted:false as const};
}
/** One already admitted target dispatch, not candidate enumeration or child startup. */
export function nativeJungleBoxAttackCandidatePrepared(skillId:NativeJungleBoxAttackSkill,actualQueryWorkerAndTargetAccepted:true){const p=selected(skillId);if(actualQueryWorkerAndTargetAccepted!==true)throw new RangeError('Original candidate acceptance required');return{combineId:p.combineId,programKey:p.combineProgramKey,programSha256:p.combineSourceSha256,declaredDurationMs:p.combineDeclaredDurationMs,durationOverrideMs:p.combineDurationOverrideMs,ageImmediateRaw:p.combineImmediateRaw,damageCommitted:false as const};}
/** Source conditional instant threshold in its OWN track clock, not root/query time. */
export function nativeJungleBoxAttackHurtTickPrepared(functionIndex:0|1,trackLocalMs:number,alreadyFired:boolean,g:{actualAcceptedChildAndConditionalTrack:true;originalUnmodifiedInstant:true}){
 if(g.actualAcceptedChildAndConditionalTrack!==true||g.originalUnmodifiedInstant!==true||![0,1].includes(functionIndex)||int(trackLocalMs,'trackLocalMs')<0||typeof alreadyFired!=='boolean')throw new RangeError('Original accepted child and conditional track clock required');
 const fire=!alreadyFired&&trackLocalMs>(functionIndex===0?0:3);return{fire,fired:alreadyFired||fire,functionIndex};
}
/** Exact original accepted-count cap1, independent of successful HP application. */
export function nativeJungleBoxAttackRepeatRejectedPrepared(acceptedCount:number,actualOriginalPerTargetRecord:true){if(actualOriginalPerTargetRecord!==true||!Number.isInteger(acceptedCount)||acceptedCount<0||acceptedCount>2147483647)throw new RangeError('Actual original target accepted history required');return acceptedCount>=1;}
