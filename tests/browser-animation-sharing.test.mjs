import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileSimulation} from '../scripts/simulation.mjs';
const {createNativeHeroRig,cloneNativeHero,NativeHeroAnimator,compileNativeAnimation,MeshBasicMaterial,AnimationMixer,Bone}=await compileSimulation(
  "export{createNativeHeroRig,cloneNativeHero}from'./native-hero';export{NativeHeroAnimator,compileNativeAnimation}from'./native-animation';export{MeshBasicMaterial,AnimationMixer,Bone}from'three';");
const manifest=JSON.parse(await readFile('public/assets/native/heroes/animations/manifest.json','utf8'));
async function fixture(hero='hou-yi'){
  const rig=JSON.parse(await readFile(`public/assets/native/heroes/${hero}.rig.json`,'utf8'));
  const row=manifest.heroes[hero].clips.find(c=>c.name==='Idle');
  const clip=JSON.parse(await readFile('public/assets/native/heroes/animations/'+row.file,'utf8'));
  return{root:createNativeHeroRig(rig,new MeshBasicMaterial()),source:{clips:[clip]}};
}
const poses=root=>{const rows=[];root.traverse(o=>rows.push([o.name,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]));return rows;};
test('hero animators share exact sample buffers while owning root-specific tracks, clips and mixers',async()=>{
  for(const hero of ['arthur','angela','hou-yi']){
    const f=await fixture(hero),before=JSON.stringify(f.source),other=cloneNativeHero(f.root);
    const a=new NativeHeroAnimator(f.root,f.source),b=new NativeHeroAnimator(other,f.source);
    const one=a.clips.get('Idle'),two=b.clips.get('Idle'),standalone=compileNativeAnimation(cloneNativeHero(f.root),f.source.clips[0]);
    assert.notEqual(one,two);assert.notEqual(a.mixer,b.mixer);assert.deepEqual(a.missingBindings,b.missingBindings);
    assert.ok(one.tracks.length>10);assert.equal(one.tracks.length,standalone.clip.tracks.length);
    for(let i=0;i<one.tracks.length;i++){
      assert.notEqual(one.tracks[i],two.tracks[i]);assert.notEqual(one.tracks[i].name,two.tracks[i].name);
      assert.equal(one.tracks[i].times,two.tracks[i].times);assert.equal(one.tracks[i].values,two.tracks[i].values);
      assert.equal(one.tracks[i].times,one.tracks[0].times);
      assert.deepEqual(one.tracks[i].times,standalone.clip.tracks[i].times);assert.deepEqual(one.tracks[i].values,standalone.clip.tracks[i].values);
    }
    assert.equal(JSON.stringify(f.source),before,'raw recovered values are untouched');a.dispose();b.dispose();
  }
});
test('actors advance independent clocks and disposing one cannot alter another pose or keys',async()=>{
  const f=await fixture(),other=cloneNativeHero(f.root),reference=cloneNativeHero(f.root);
  const a=new NativeHeroAnimator(f.root,f.source),b=new NativeHeroAnimator(other,f.source),mixer=new AnimationMixer(reference);
  const compiled=compileNativeAnimation(reference,f.source.clips[0]);mixer.clipAction(compiled.clip).play();
  const state={animationName:'',animationSequence:1,stun:0,channel:0};a.update(.1,state,false);b.update(.3,state,false);mixer.update(.3);
  assert.equal(a.mixer.existingAction(a.clips.get('Idle')).time,.1);assert.equal(b.mixer.existingAction(b.clips.get('Idle')).time,.3);
  assert.deepEqual(poses(other),poses(reference));const keys=b.clips.get('Idle').tracks.map(t=>[...t.values]);
  a.dispose();b.update(.2,state,false);mixer.update(.2);assert.deepEqual(poses(other),poses(reference));
  assert.deepEqual(b.clips.get('Idle').tracks.map(t=>[...t.values]),keys);b.dispose();mixer.stopAllAction();mixer.uncacheRoot(reference);
});
test('standalone inspector compilation retains independent mutable times and values',async()=>{
  const f=await fixture(),animator=new NativeHeroAnimator(f.root,f.source);
  const a=compileNativeAnimation(f.root,f.source.clips[0]),b=compileNativeAnimation(f.root,f.source.clips[0]);
  const shared=animator.clips.get('Idle').tracks[0],before=[...shared.times],value=shared.values[0];
  assert.notEqual(a.clip.tracks[0].times,shared.times);assert.notEqual(a.clip.tracks[0].values,shared.values);
  a.clip.tracks[0].scale(2);a.clip.tracks[0].values[0]+=1;
  assert.deepEqual([...shared.times],before);assert.deepEqual([...b.clip.tracks[0].times],before);
  assert.equal(shared.values[0],value);assert.equal(b.clip.tracks[0].values[0],value);animator.dispose();
});
test('last-owner disposal releases the prepared cache, and repeated disposal cannot evict another owner',async()=>{
  const f=await fixture(),a=new NativeHeroAnimator(f.root,f.source),b=new NativeHeroAnimator(cloneNativeHero(f.root),f.source);
  const old=b.clips.get('Idle').tracks[0].values;
  const bad={...f.source.clips[0],tracks:[{...f.source.clips[0].tracks[0],width:99}]};
  assert.throws(()=>new NativeHeroAnimator(cloneNativeHero(f.root),{clips:[...f.source.clips,bad]}),/Invalid native track/);
  a.dispose();a.dispose();const c=new NativeHeroAnimator(cloneNativeHero(f.root),f.source);
  assert.equal(c.clips.get('Idle').tracks[0].values,old,'live owner retains shared keys');
  b.dispose();c.dispose();const next=new NativeHeroAnimator(cloneNativeHero(f.root),f.source);
  assert.notEqual(next.clips.get('Idle').tracks[0].values,old,'no global converted-key retention after last owner');
  assert.deepEqual(next.clips.get('Idle').tracks[0].values,old);next.dispose();
});
test('path indexing retains exact missing/ambiguous binding checks and rejects malformed tracks',async()=>{
  const f=await fixture(),clip=f.source.clips[0],missing={...clip,tracks:[{...clip.tracks[0],path:'absent/source/path'}]};
  const animator=new NativeHeroAnimator(f.root,{clips:[missing]});assert.deepEqual(animator.missingBindings.get('Idle'),['absent/source/path']);animator.dispose();
  assert.throws(()=>new NativeHeroAnimator(f.root,{clips:[{...clip,tracks:[{...clip.tracks[0],width:99}]}]}),/Invalid native track/);
  const sourceRoot=f.root.children.find(o=>o.userData.nativePathId===f.root.userData.nativeAnimationRootPathId);
  const bone=new Bone();bone.name=sourceRoot.children[0].name;sourceRoot.add(bone);
  const path=bone.name,track={path,attribute:'position',width:3,values:clip.times.flatMap(()=>[0,0,0])};
  assert.throws(()=>new NativeHeroAnimator(f.root,{clips:[{...clip,tracks:[track]}]}),/Ambiguous native animation path/);
});
