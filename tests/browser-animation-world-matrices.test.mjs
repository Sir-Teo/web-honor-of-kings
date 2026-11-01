import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileSimulation} from '../scripts/simulation.mjs';
const {createNativeHeroRig,NativeHeroAnimator,createNativeLegacyPosePlayer,nativeLegacyPoseProfile,Scene,Group,MeshBasicMaterial}=await compileSimulation(
  "export{createNativeHeroRig}from'./native-hero';export{NativeHeroAnimator}from'./native-animation';export{createNativeLegacyPosePlayer}from'./native-legacy-pose-player';export{nativeLegacyPoseProfile}from'./native-legacy-pose-profile';export{Scene,Group,MeshBasicMaterial}from'three';");
const base='public/assets/native/heroes/';
const manifest=JSON.parse(await readFile(base+'animations/manifest.json'));
async function fixture(hero){
  const rig=JSON.parse(await readFile(base+hero+'.rig.json')),clips=[],raw=new Map();
  for(const name of ['Idle','Run','Atk1',...(hero==='angela'?['Spell1']:[])]){
    const row=manifest.heroes[hero].clips.find(c=>c.name===name);clips.push(JSON.parse(await readFile(base+'animations/'+row.file)));
    const legacy=nativeLegacyPoseProfile.heroes[hero]?.clips.find(c=>c.name===name);
    if(legacy)raw.set(name,{clip:JSON.parse(await readFile(base+'source-animations/'+legacy.sourceCurveFile)),curveSha256:legacy.sourceCurveSha256});
  }
  const scene=new Scene(),actors=Array.from({length:2},()=>{const parent=new Group(),root=createNativeHeroRig(rig,new MeshBasicMaterial());parent.add(root);scene.add(parent);return{parent,root};});
  return{scene,actors,source:{clips,...(raw.size?{legacy:{hero,clips:raw}}:{})},raw};
}
function snapshot(root){const rows=[];root.traverse(o=>{rows.push([o.name,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),...o.matrixWorld.elements]);if(o.isSkinnedMesh){o.skeleton.update();rows.push([...o.skeleton.boneMatrices]);}});return rows;}
function dispose(f){for(const a of f.actors)a.root.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.dispose();o.geometry.dispose();o.material.dispose();}});}
const state={animationSequence:0,animationName:'',stun:0,channel:0};
test('deferred source poses leave world traversal to the scene while standalone inspection stays immediate',async()=>{
  for(const hero of ['angela','hou-yi']){
    const f=await fixture(hero),players=f.actors.map((a,i)=>createNativeLegacyPosePlayer(a.root,hero,i===0));
    const counts=[0,0];f.actors.forEach((a,i)=>{const update=a.root.updateMatrixWorld;a.root.updateMatrixWorld=function(force){counts[i]++;return update.call(this,force);};});
    for(const name of ['Idle','Run','Atk1']){
      const source=f.raw.get(name);players.forEach(p=>p.sample(source,source.clip.start+.173));
      assert.equal(counts[1],0,'deferred sampler must not eagerly traverse');assert.ok(counts[0]>0);
    }
    f.actors.forEach(a=>{a.parent.position.set(4,2,-3);a.parent.rotation.y=.43;a.parent.scale.setScalar(.8);});
    f.scene.updateMatrixWorld();assert.deepEqual(snapshot(f.actors[0].root),snapshot(f.actors[1].root));
    const before=snapshot(f.actors[1].root);assert.throws(()=>players[1].sample(f.raw.get('Idle'),100),/Outside retained clip interval/);assert.deepEqual(snapshot(f.actors[1].root),before);dispose(f);
  }
});
test('deferred animator matrices and skin palettes match ordinary playback after final parent placement',async()=>{
  for(const hero of ['arthur','angela','hou-yi']){
    const f=await fixture(hero),animators=f.actors.map((a,i)=>new NativeHeroAnimator(a.root,f.source,{deferWorldMatrices:i===1}));
    for(let frame=0;frame<40;frame++){
      const name=['Idle','Run','Atk1'][Math.floor(frame/13)%3],s={...state,heroId:hero,animationSequence:Math.floor(frame/13),animationName:name};
      animators.forEach(a=>a.update(.017,s,name==='Run'));
      f.actors.forEach(a=>{a.parent.position.set(frame*.1,2,-3);a.parent.rotation.y=frame*.03;a.parent.scale.setScalar(.7+frame*.001);});
      f.scene.updateMatrixWorld();assert.deepEqual(snapshot(f.actors[0].root),snapshot(f.actors[1].root));
    }
    animators.forEach(a=>a.dispose());dispose(f);
  }
});
test('queued Angela fade retains exact world and skin matrices with deferred traversal and Idle-only no-write channels',async()=>{
  const f=await fixture('angela'),animators=f.actors.map((a,i)=>new NativeHeroAnimator(a.root,f.source,{deferWorldMatrices:i===1}));
  for(const [dt,s]of [[.63,{...state,heroId:'angela'}],...[.031,.04,.08,.17,.09].map(dt=>[dt,{...state,heroId:'angela',animationSequence:1,animationName:'Spell1'}])]){
    animators.forEach(a=>a.update(dt,s,false));f.actors.forEach(a=>{a.parent.position.x+=.1;a.parent.rotation.y+=.05;});
    f.scene.updateMatrixWorld();assert.deepEqual(snapshot(f.actors[0].root),snapshot(f.actors[1].root));
  }
  animators.forEach(a=>a.dispose());dispose(f);
});
