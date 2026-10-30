import type {NativeRawPoint} from './native-movement';
export const NATIVE_S2_CONDITIONAL_LIFECYCLE_SOURCE={proofSha256:'c17a5dfae49c653075c29d2ee3c51db2ce582bf8329923c55dd38c6964aa54cd',poolDurationMs:3000,childDeclaredDurationMs:4358,visualRemovalTime:null} as const;
/** These runtime branch gates cannot be inferred solely from an AGE condition. */
export interface NativeS2ConditionalAdmission {
 originalDefault14200:true;ordinaryKindMembership:true;
 forwardActionPassNoReentry:true;noMutatingObservers:true;
 selectedTracksEnabled79:true;selectedTracksNeverStarted:true;
 noFinishedOrExternallyStoppedTracks:true;unchangedNoStopExecutionFlags:true;
 emptyConditionExpressions:true;validObject2CommonFrame:true;
 spawnContextOverride:false;successfulObject3Allocation:true;
}
function admit(a:NativeS2ConditionalAdmission){for(const k of ['originalDefault14200','ordinaryKindMembership','forwardActionPassNoReentry','noMutatingObservers','selectedTracksEnabled79','selectedTracksNeverStarted','noFinishedOrExternallyStoppedTracks','unchangedNoStopExecutionFlags','emptyConditionExpressions','validObject2CommonFrame','successfulObject3Allocation'] as const)if(a[k]!==true)throw new RangeError(`Unproved conditional S2 branch: ${k}`);if(a.spawnContextOverride!==false)throw new RangeError('Unchanged ordinary spawn context required');}
function integer(n:number,label:string,max=4358){if(!Number.isInteger(n)||n<0||n>max)throw new RangeError(`${label} outside admitted action clock`);return n;}
export type NativeS2ConditionalRequest=
 |{kind:'cameraTrackAdvance';track:9;localMs:number}
 |{kind:'poolSpawn';track:10;actorId:3;localMs:number;initialPosition:NativeRawPoint}
 |{kind:'poolCollisionTick';track:11;localMs:number}
 |{kind:'poolMotionUpdate';track:14;localMs:number}
 |{kind:'poolHitUpdate';track:17|18;localMs:number}
 |{kind:'stopTrack';track:19|20|21|23;targetTrack:2|3|5|8;localMs:number};
/** One first activation at a later track's visit in the same ordinary pass as
 * dependency8 publication. Conditional0/1 particle/camp branches are omitted.
 * A request describes ordered source admission, not a renderer operation. */
export function planNativeS2ConditionalActivation(input:{actionTimeMs:number;actionDeltaMs:number;dependencyPublished:boolean;object2Position:NativeRawPoint},admission:NativeS2ConditionalAdmission){
 admit(admission);integer(input.actionTimeMs,'publication',858);integer(input.actionDeltaMs,'delta',858);if(input.actionDeltaMs>input.actionTimeMs)throw new RangeError('Action delta exceeds current child clock');if(typeof input.dependencyPublished!=='boolean')throw new RangeError('Explicit selected dependency required');
 const position={...input.object2Position};for(const n of Object.values(position))if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native raw integer object2 position required');
 const localMs=input.actionDeltaMs,requests:NativeS2ConditionalRequest[]=[];
 if(input.dependencyPublished){
  requests.push({kind:'cameraTrackAdvance',track:9,localMs},{kind:'poolSpawn',track:10,actorId:3,localMs,initialPosition:position},{kind:'poolCollisionTick',track:11,localMs},{kind:'poolMotionUpdate',track:14,localMs},{kind:'poolHitUpdate',track:17,localMs},{kind:'poolHitUpdate',track:18,localMs});
  for(const [track,targetTrack]of [[19,2],[20,3],[21,5],[23,8]] as const)requests.push({kind:'stopTrack',track,targetTrack,localMs});
 }
 return{requests,implicitTrackClockOriginMs:input.dependencyPublished?input.actionTimeMs-input.actionDeltaMs:null,firstPoolLocalMs:input.dependencyPublished?localMs:null,
  object2Removal:input.dependencyPublished?'queued-on-selected-SpawnObject-leave' as const:null,
  missileParticle5:'delay0-context-release-under-started-valid-guards' as const,wholeChildStopped:false as const,poolPhysicsApplied:false as const};
}
/** Already active selected pool-duration track only. Source current68 accumulates
 * effectiveActionDelta; end3000 is inclusive. No hard wall-clock expiry inferred. */
export function advanceNativeS2PoolTrackClock(previousLocalMs:number,effectiveActionDeltaMs:number){
 integer(previousLocalMs,'previous local');integer(effectiveActionDeltaMs,'effective delta');const localMs=previousLocalMs+effectiveActionDeltaMs;if(localMs>2147483647)throw new RangeError('Clock overflow outside ordinary subset');return{localMs,ordinaryUpdate:localMs<=3000,leaveBeforeOrdinaryUpdate:previousLocalMs<=3000&&localMs>3000};
}
