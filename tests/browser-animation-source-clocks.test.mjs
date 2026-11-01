import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';
import{compileSimulation}from'../scripts/simulation.mjs';
const{loadNativeAnimations,NativeHeroAnimator,createNativeHeroRig,MeshBasicMaterial,Scene,Group,nativeLegacyPoseProfile}=await compileSimulation(
 "export{loadNativeAnimations,NativeHeroAnimator}from'./native-animation';export{createNativeHeroRig}from'./native-hero';export{MeshBasicMaterial,Scene,Group}from'three';export{nativeLegacyPoseProfile}from'./native-legacy-pose-profile';");
const base='/assets/native/heroes/',manifest=JSON.parse(await readFile('public'+base+'animations/manifest.json'));
const bytes=new Map();for(const hero of ['arthur','angela','hou-yi'])for(const c of manifest.heroes[hero].clips)bytes.set(base+'animations/'+c.file,await readFile('public'+base+'animations/'+c.file));
for(const hero of ['angela','hou-yi'])for(const c of nativeLegacyPoseProfile.heroes[hero].clips)bytes.set(base+'source-animations/'+c.sourceCurveFile,await readFile('public'+base+'source-animations/'+c.sourceCurveFile));
const requests=[];let mode='good';const savedFetch=globalThis.fetch;
async function mockFetch(url){
 requests.push(url);
 if(url===base+'animations/manifest.json'){
  if(mode==='manifest-http')return new Response('',{status:503});
  const m=structuredClone(manifest),rows=m.heroes['hou-yi'].clips;
  if(mode==='duration')rows[0].duration+=.1;
  if(mode==='sha')rows[0].source.sha256='wrong';
  if(mode==='file')rows[0].source.file_key='wrong';
  if(mode==='path')rows[0].source.path_id='wrong';
  if(mode==='duplicate')rows[1]=rows[0];
  if(mode==='missing')rows.pop();
  return Response.json(m);
 }
 assert.ok(bytes.has(url),'Unexpected animation request: '+url);
 if(mode==='curve-hash'&&url===base+'source-animations/'+nativeLegacyPoseProfile.heroes.angela.clips[0].sourceCurveFile)return new Response('{}');
 return new Response(bytes.get(url));
}
const run=async fn=>{globalThis.fetch=mockFetch;try{await fn();}finally{globalThis.fetch=savedFetch;mode='good';}};
const loaded=new Map();
test('source-clock loader retries manifest/hash failures, coalesces requests and skips every sampled legacy payload',()=>run(async()=>{
 mode='manifest-http';const a=loadNativeAnimations('angela','source-curves');assert.equal(loadNativeAnimations('angela','source-curves'),a);await assert.rejects(a,/503/);
 mode='curve-hash';await assert.rejects(loadNativeAnimations('angela','source-curves'),/hash mismatch/);
 mode='good';const promise=loadNativeAnimations('angela','source-curves');assert.equal(loadNativeAnimations('angela','source-curves'),promise);
 const source=await promise;loaded.set('angela',source);assert.equal(loadNativeAnimations('angela','source-curves'),promise);assert.equal(source.clips.length,17);
 assert.ok(source.clips.every(c=>c.tracks.length===0&&c.times.length===0));assert.equal(source.legacy.clips.size,17);
 assert.equal(requests.filter(u=>u.startsWith(base+'animations/')&&!u.endsWith('manifest.json')).length,0);
 const retry=base+'source-animations/'+nativeLegacyPoseProfile.heroes.angela.clips[0].sourceCurveFile;assert.equal(requests.filter(u=>u===retry).length,2);
}));
test('source-clock identities, complete clip coverage and durations fail visibly and a repaired manifest retries',()=>run(async()=>{
 const {loadClockFixture}=await compileSimulation("export{loadNativeAnimations as loadClockFixture}from'./native-animation';");
 for(const invalid of ['duration','sha','file','path','duplicate','missing']){mode=invalid;await assert.rejects(loadClockFixture('hou-yi','source-curves'),/clock|manifest/,invalid);}
 mode='good';const source=await loadClockFixture('hou-yi','source-curves');assert.equal(source.clips.length,14);
 loaded.set('hou-yi',await loadNativeAnimations('hou-yi','source-curves'));
 assert.ok(source.clips.every(c=>c.tracks.length===0));assert.equal(source.legacy.clips.size,14);
}));
test('complete inspection sources remain independently cached with all sampled tracks and shared verified curves',()=>run(async()=>{
 for(const hero of ['angela','hou-yi']){
  const clocks=loaded.get(hero),promise=loadNativeAnimations(hero);assert.equal(loadNativeAnimations(hero),promise);const complete=await promise;
  assert.notEqual(complete,clocks);assert.equal(complete.clips.length,clocks.clips.length);assert.ok(complete.clips.every(c=>c.tracks.length>0));
  for(const c of complete.clips){assert.equal(c.duration,clocks.clips.find(m=>m.name===c.name).duration);assert.equal(complete.legacy.clips.get(c.name),clocks.legacy.clips.get(c.name));}
  loaded.set(hero+'-complete',complete);assert.equal(await loadNativeAnimations(hero,'source-curves'),clocks);
 }
}));
test('Arthur retains its complete sampled animation loader and shared promise in gameplay mode',()=>run(async()=>{
 const promise=loadNativeAnimations('arthur','source-curves');assert.equal(loadNativeAnimations('arthur'),promise);const source=await promise;
 assert.equal(source.clips.length,12);assert.ok(source.clips.every(c=>c.tracks.length>0));assert.equal(source.legacy,undefined);
}));
function roots(hero){return readFile('public'+base+hero+'.rig.json').then(bytes=>{const scene=new Scene();const actors=Array.from({length:2},()=>{const parent=new Group(),root=createNativeHeroRig(JSON.parse(bytes),new MeshBasicMaterial());parent.add(root);scene.add(parent);return{parent,root};});return{scene,actors};});}
const snapshot=root=>{const rows=[];root.traverse(o=>{rows.push([o.name,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),...o.matrixWorld.elements]);if(o.isSkinnedMesh){o.skeleton.update();rows.push([...o.skeleton.boneMatrices]);}});return rows;};
function dispose(f,animators){animators.forEach(a=>a.dispose());for(const a of f.actors)a.root.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.dispose();o.geometry.dispose();o.material.dispose();}});}
test('all31 legacy clips retain exact poses, world/skin matrices and independent clocks with empty-track gameplay clips',async()=>{
 for(const hero of ['angela','hou-yi']){
  const f=await roots(hero),animators=f.actors.map((a,i)=>new NativeHeroAnimator(a.root,loaded.get(hero+(i?'-complete':'')),{deferWorldMatrices:true}));let seq=0;
  for(const clip of loaded.get(hero).clips){seq++;for(const dt of [.017,.213,clip.duration+.031]){
   animators.forEach(a=>a.update(dt,{animationSequence:seq,animationName:clip.name,stun:0,channel:0},false));
   f.actors.forEach(a=>{a.parent.position.x+=.17;a.parent.rotation.y+=.07;});f.scene.updateMatrixWorld();
   assert.deepEqual(snapshot(f.actors[0].root),snapshot(f.actors[1].root),hero+'/'+clip.name);
   for(const name of animators[0].clips.keys()){const a=animators[0].mixer.existingAction(animators[0].clips.get(name)),b=animators[1].mixer.existingAction(animators[1].clips.get(name));assert.equal(a?.time,b?.time);}
  }}dispose(f,animators);
 }
});
test('Angela queued Idle/Spell1 fade, speed and no-write channels remain identical without sampled mixer tracks',async()=>{
 const f=await roots('angela'),animators=f.actors.map((a,i)=>new NativeHeroAnimator(a.root,loaded.get('angela'+(i?'-complete':'')),{deferWorldMatrices:true}));
 for(const [dt,state]of [[.63,{heroId:'angela',animationSequence:0,animationName:'',stun:0,channel:0}],...[.031,.04,.08,.17,.09].map(dt=>[dt,{heroId:'angela',animationSequence:1,animationName:'Spell1',stun:0,channel:0}])]){
  animators.forEach(a=>a.update(dt,state,false));f.scene.updateMatrixWorld();assert.deepEqual(snapshot(f.actors[0].root),snapshot(f.actors[1].root));
  const actions=animators.map(a=>a.mixer.existingAction(a.clips.get('Spell1')));assert.equal(actions[0]?.time,actions[1]?.time);assert.equal(actions[0]?.getEffectiveTimeScale(),actions[1]?.getEffectiveTimeScale());
 }
 animators.forEach(a=>a.play('Run'));animators.forEach(a=>a.update(.13,{heroId:'angela',animationSequence:1,animationName:'Spell1',stun:0,channel:0},true));f.scene.updateMatrixWorld();assert.deepEqual(snapshot(f.actors[0].root),snapshot(f.actors[1].root));dispose(f,animators);
});
