import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * as THREE from 'three';export {createNativeHeroRig} from './src/native-hero';export * from './src/native-legacy-pose-player';export {nativeLegacyPoseProfile} from './src/native-legacy-pose-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {THREE,createNativeHeroRig,createNativeLegacyPosePlayer,loadNativeLegacyPoseClip,hasNativeLegacyPose,nativeLegacyPoseProfile}=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const base='public/assets/native/heroes/';
test('source pose inspection preserves exact path identities and reflects native local channels once',async()=>{
 for(const hero of ['angela','hou-yi']){
  const rig=JSON.parse(await readFile(`${base}${hero}.rig.json`,'utf8'));
  const root=createNativeHeroRig(rig,new THREE.MeshBasicMaterial()),player=createNativeLegacyPosePlayer(root,hero),row=nativeLegacyPoseProfile.heroes[hero].clips.find(clip=>clip.name==='Idle');
  const source={clip:JSON.parse(await readFile(`${base}source-animations/${row.sourceCurveFile}`,'utf8')),curveSha256:row.sourceCurveSha256};
  const identities=new Map();root.traverse(object=>{if(object.userData.nativePathId)identities.set(object.userData.nativePathId,object);});
  const rest=new Map([...identities].map(([id,o])=>[id,[...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]]));
  const result=player.sample(source,.717);
  assert.ok(result.admitted);assert.ok(result.poses.length>100);
  for(const pose of result.poses){const object=identities.get(pose.transform.pathId);assert.equal(object.userData.nativeFileKey,pose.transform.fileKey);
   if(pose.attribute==='rotation')assert.deepEqual(object.quaternion.toArray(),[pose.values[0],-pose.values[1],-pose.values[2],pose.values[3]]);
   else if(pose.attribute==='position')assert.deepEqual(object.position.toArray(),[-pose.values[0],pose.values[1],pose.values[2]]);
   else assert.deepEqual(object.scale.toArray(),pose.values);
  }
  const before=[...identities.values()].map(o=>o.matrixWorld.toArray());
  assert.throws(()=>player.sample(source,source.clip.stop+1),/Outside retained clip interval/);
  assert.deepEqual([...identities.values()].map(o=>o.matrixWorld.toArray()),before,'rejected time must not mutate the current pose');
  player.restore();for(const [id,o]of identities)assert.deepEqual([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()],rest.get(id));
  const sourceRoot=[...identities.values()].find(o=>o.userData.nativePathId===nativeLegacyPoseProfile.heroes[hero].rootTransform.pathId);sourceRoot.userData.nativeFileKey='wrong-source';
  assert.throws(()=>createNativeLegacyPosePlayer(root,hero),/Exact source legacy component root unresolved/);
  root.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.dispose();o.geometry.dispose();o.material.dispose();}});
 }
 assert.equal(hasNativeLegacyPose('arthur'),false);
});
test('source clip loader authenticates bytes and retries a rejected carrier before caching success',async()=>{
 const hero='hou-yi',row=nativeLegacyPoseProfile.heroes[hero].clips.find(c=>c.name==='Idle'),bytes=await readFile(`${base}source-animations/${row.sourceCurveFile}`),saved=globalThis.fetch;
 let corrupt=true,count=0;
 globalThis.fetch=async url=>{assert.equal(url,`/assets/native/heroes/source-animations/${row.sourceCurveFile}`);count++;const value=corrupt?Buffer.from('{}'):bytes;return{ok:true,arrayBuffer:async()=>value.buffer.slice(value.byteOffset,value.byteOffset+value.byteLength)};};
 try{await assert.rejects(loadNativeLegacyPoseClip(hero,'Idle'),/hash mismatch/);corrupt=false;const good=await loadNativeLegacyPoseClip(hero,'Idle');assert.equal(good.curveSha256,row.sourceCurveSha256);assert.equal(good.clip.name,'Idle');assert.equal(await loadNativeLegacyPoseClip(hero,'Idle'),good);assert.equal(count,2);}finally{globalThis.fetch=saved;}
});
