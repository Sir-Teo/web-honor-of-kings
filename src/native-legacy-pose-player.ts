import {assetSha256} from './asset-sha256';
import * as THREE from 'three';
import {nativeLegacyPoseProfile} from './native-legacy-pose-profile';
import {sampleNativeLegacySingleClipPose, type NativeLegacyPoseClip, type NativeLegacyPoseTarget, type NativeLegacySingleClipAdmission} from './native-legacy-pose';
import {sampleNativeAngelaIdleSpell1Crossfade} from './native-legacy-crossfade';

const profiles=nativeLegacyPoseProfile.heroes;
export type NativeLegacyHero=keyof typeof profiles;
export const hasNativeLegacyPose=(hero:string):hero is NativeLegacyHero=>Object.hasOwn(profiles,hero);
export interface VerifiedNativeLegacyClip { clip:NativeLegacyPoseClip; curveSha256:string }
const clips=new Map<string,Promise<VerifiedNativeLegacyClip>>();
/** Authenticate the complete source curve carrier before admitting its channels. */
export function loadNativeLegacyPoseClip(hero:NativeLegacyHero,name:string) {
  const key=`${hero}:${name}`;
  let promise=clips.get(key);
  if(!promise){
    promise=(async()=>{
      const row=profiles[hero].clips.find(clip=>clip.name===name);
      if(!row)throw new Error(`Native legacy source clip unavailable: ${hero}/${name}`);
      const response=await fetch(`/assets/native/heroes/source-animations/${row.sourceCurveFile}`);
      if(!response.ok)throw new Error(`Native legacy source clip: ${response.status}`);
      const bytes=await response.arrayBuffer(),curveSha256=await assetSha256(bytes);
      if(curveSha256!==row.sourceCurveSha256)throw new Error('Native legacy source curve hash mismatch');
      return{clip:JSON.parse(new TextDecoder().decode(bytes)) as NativeLegacyPoseClip,curveSha256};
    })().catch(error=>{clips.delete(key);throw error;});
    clips.set(key,promise);
  }
  return promise;
}

/** Explicit single-state pose inspector. No implicit loop, transition, clock or extra mixer tick.
 * Rendering callers may defer world matrices until their scene traversal;
 * standalone inspection updates them immediately by default. */
export function createNativeLegacyPosePlayer(root:THREE.Object3D,hero:NativeLegacyHero,updateWorldMatrices=true) {
  const profile=profiles[hero],objects=new Map<string,THREE.Object3D>(),nodes:NativeLegacyPoseTarget['nodes'][number][]=[];
  const candidates:THREE.Object3D[]=[];
  root.traverse(object=>{if(object.userData.nativePathId===profile.rootTransform.pathId&&object.userData.nativeFileKey===profile.rootTransform.fileKey)candidates.push(object);});
  if(candidates.length!==1)throw new Error('Exact source legacy component root unresolved');
  function visit(object:THREE.Object3D,path:string){
    if(object.userData.nativePathId&&object.userData.nativeFileKey){
      if(objects.has(path))throw new Error(`Ambiguous legacy transform path ${path}`);
      objects.set(path,object);nodes.push({path,source:{fileKey:object.userData.nativeFileKey,pathId:object.userData.nativePathId}});
    }
    for(const child of object.children)visit(child,path?`${path}/${child.name}`:child.name);
  }
  visit(candidates[0],'');
  const target:NativeLegacyPoseTarget={rootTransform:{fileKey:profile.rootTransform.fileKey,pathId:profile.rootTransform.pathId},nodes};
  const rest=[...objects.values()].map(object=>({object,position:object.position.clone(),quaternion:object.quaternion.clone(),scale:object.scale.clone()}));
  function restore(){for(const entry of rest){entry.object.position.copy(entry.position);entry.object.quaternion.copy(entry.quaternion);entry.object.scale.copy(entry.scale);}}
  function apply(poses:readonly {path:string;attribute:'position'|'rotation'|'scale';values:readonly number[]}[]){
    for(const pose of poses){
      const object=objects.get(pose.path)!;
      if(pose.attribute==='position')object.position.set(-pose.values[0],pose.values[1],pose.values[2]);
      else if(pose.attribute==='rotation')object.quaternion.set(pose.values[0],-pose.values[1],-pose.values[2],pose.values[3]);
      else object.scale.fromArray(pose.values);
    }
    if(updateWorldMatrices)root.updateMatrixWorld(true);
  }
  return{restore,capture(){
    const saved=[...objects.values()].map(object=>({object,position:object.position.clone(),quaternion:object.quaternion.clone(),scale:object.scale.clone()}));
    return()=>{for(const entry of saved){entry.object.position.copy(entry.position);entry.object.quaternion.copy(entry.quaternion);entry.object.scale.copy(entry.scale);}};
  },sample(source:VerifiedNativeLegacyClip,time:number){
    const admission:NativeLegacySingleClipAdmission={completeStateList:true,alreadyWrappedAbsoluteClipTime:true,sourceAbsentPathPolicy:'report-native-skips',verifiedSourceCurveSha256:source.curveSha256,
      states:profile.clips.map(row=>({enabled:row.name===source.clip.name,weight:row.name===source.clip.name?1:0,layer:0,blendMode:0,mixingTransformCount:0,clip:row.source}))};
    const result=sampleNativeLegacySingleClipPose(hero,source.clip,time,target,admission);
    if(!result.admitted)throw new Error(result.reasons.join(' '));
    restore();
    apply(result.poses);return result;
  },sampleAngelaIdleSpell1(idle:VerifiedNativeLegacyClip,spell1:VerifiedNativeLegacyClip,idleTime:number,spellTime:number,
    states:NativeLegacySingleClipAdmission['states']){
    if(hero!=='angela')throw new Error('Angela crossfade target required');
    const result=sampleNativeAngelaIdleSpell1Crossfade(idle.clip,spell1.clip,idleTime,spellTime,target,{
      completeStateList:true,states,alreadyWrappedAbsoluteClipTimes:true,conditionalSameLayerControllerPathAdmitted:true,
      verifiedIdleCurveSha256:idle.curveSha256,verifiedSpell1CurveSha256:spell1.curveSha256,
    });
    // No restore: absent contributing bindings preserve the preceding local value.
    apply(result.poses);return result;
  }};
}
