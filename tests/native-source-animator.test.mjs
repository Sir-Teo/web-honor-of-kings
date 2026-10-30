import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * as THREE from 'three';export{createNativeHeroRig}from'./src/native-hero';export{NativeHeroAnimator}from'./src/native-animation';export{createNativeLegacyPosePlayer}from'./src/native-legacy-pose-player';export{nativeLegacyPoseProfile}from'./src/native-legacy-pose-profile';export{nativeAngelaS1QueuedLegacyEntry}from'./src/native-angela-s1-animation-entry';export{stepNativeLegacyFadeWeight}from'./src/native-legacy-crossfade';export{createNativeAngelaS1QueuedClock,stepNativeAngelaS1QueuedClock}from'./src/native-angela-s1-clock';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{THREE,createNativeHeroRig,NativeHeroAnimator,createNativeLegacyPosePlayer,nativeLegacyPoseProfile,nativeAngelaS1QueuedLegacyEntry,stepNativeLegacyFadeWeight,createNativeAngelaS1QueuedClock,stepNativeAngelaS1QueuedClock}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const base='public/assets/native/heroes/',manifest=JSON.parse(await readFile(base+'animations/manifest.json','utf8'));
async function fixture(hero,names=['Idle','Run']){const rig=JSON.parse(await readFile(base+hero+'.rig.json','utf8')),clips=[],raw=new Map();for(const name of names){const old=manifest.heroes[hero].clips.find(c=>c.name===name),row=nativeLegacyPoseProfile.heroes[hero].clips.find(c=>c.name===name);clips.push(JSON.parse(await readFile(base+'animations/'+old.file,'utf8')));raw.set(name,{clip:JSON.parse(await readFile(base+'source-animations/'+row.sourceCurveFile,'utf8')),curveSha256:row.sourceCurveSha256});}return{rig,clips,raw};}
const local=root=>{const values=[];root.traverse(o=>{if(o.userData.nativePathId)values.push([o.userData.nativePathId,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]);});return values;};
const dispose=root=>root.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.dispose();o.geometry.dispose();o.material.dispose();}});
const state={animationSequence:0,animationName:'',stun:0,channel:0};
test('Game Angela S1 applies the conditional event speed to source poses while inspector clocks and Idle stay unscaled',async()=>{
 const hero='angela',f=await fixture(hero,['Idle','Run','Spell1']),roots=Array.from({length:2},()=>createNativeHeroRig(f.rig,new THREE.MeshBasicMaterial()));
 const animator=new NativeHeroAnimator(roots[0],{clips:f.clips,legacy:{hero,clips:f.raw}}),reference=createNativeLegacyPosePlayer(roots[1],hero);
 const source=f.raw.get('Spell1'),speed=Math.fround(Math.fround(source.clip.stop-source.clip.start)/Math.fround(Math.fround(1066)*Math.fround(.001)));
 const cast={...state,heroId:'angela',animationSequence:1,animationName:'Spell1'};
 animator.update(.2,cast,false);const action=animator.mixer.existingAction(animator.clips.get('Spell1'));
 assert.equal(action.getEffectiveTimeScale(),speed);assert.equal(action.time,.2*speed);
 reference.sample(source,source.clip.start+action.time);assert.deepEqual(local(roots[0]),local(roots[1]));
 animator.play('Spell1',true);assert.equal(action.getEffectiveTimeScale(),1,'public source/inspector playback retains its explicit unscaled clock');
 animator.update(.1,{...state,animationSequence:2,animationName:'Spell1'},false);assert.equal(action.time,.1);
 animator.update(2,{...cast,animationSequence:3},false);animator.update(.1,{...cast,animationSequence:3},false);
 assert.equal(animator.mixer.existingAction(animator.clips.get('Idle')).getEffectiveTimeScale(),1);
 animator.dispose();roots.forEach(dispose);
});
test('practice animator applies original legacy channels after the existing clock, through loops and clip changes',async()=>{
 for(const hero of['angela','hou-yi']){
  const f=await fixture(hero),roots=Array.from({length:3},()=>createNativeHeroRig(f.rig,new THREE.MeshBasicMaterial()));
  const animator=new NativeHeroAnimator(roots[0],{clips:f.clips,legacy:{hero,clips:f.raw}}),reference=createNativeLegacyPosePlayer(roots[1],hero),old=new NativeHeroAnimator(roots[2],{clips:f.clips});
  animator.update(.717,state,false);old.update(.717,state,false);reference.sample(f.raw.get('Idle'),.717);
  assert.deepEqual(local(roots[0]),local(roots[1]));assert.notDeepEqual(local(roots[0]),local(roots[2]),'off-grid source evaluation replaces export interpolation');
  animator.update(f.clips[0].duration+.183,state,false);const idleTime=animator.mixer.existingAction(animator.clips.get('Idle')).time;
  assert.ok(idleTime>=0&&idleTime<f.clips[0].duration);reference.sample(f.raw.get('Idle'),idleTime);assert.deepEqual(local(roots[0]),local(roots[1]));
  animator.update(.217,state,true);reference.sample(f.raw.get('Run'),.217);assert.deepEqual(local(roots[0]),local(roots[1]),'clip change restores unbound base channels before source application');
  animator.play('Run',true);animator.update(f.clips[1].duration+.2,state,false);reference.sample(f.raw.get('Run'),f.raw.get('Run').clip.stop);
  assert.deepEqual(local(roots[0]),local(roots[1]),'one-shot endpoint samples the exact source stop before returning to Idle');
  animator.update(.1,state,false);reference.sample(f.raw.get('Idle'),.1);assert.deepEqual(local(roots[0]),local(roots[1]));
  animator.dispose();old.dispose();roots.forEach(dispose);
 }
});
test('source clock duration and additional/weighted action violations fail explicitly',async()=>{
 const hero='hou-yi',f=await fixture(hero),root=createNativeHeroRig(f.rig,new THREE.MeshBasicMaterial());
 const mismatched=structuredClone(f.clips);mismatched[0].duration+=.01;
 assert.throws(()=>new NativeHeroAnimator(root,{clips:mismatched,legacy:{hero,clips:f.raw}}),/duration differs/);
 const animator=new NativeHeroAnimator(root,{clips:f.clips,legacy:{hero,clips:f.raw}});animator.update(.1,state,false);
 const action=animator.mixer.existingAction(animator.clips.get('Idle'));action.setEffectiveWeight(.5);assert.throws(()=>animator.update(.1,state,false),/one ordinary weight1/);action.setEffectiveWeight(1);
 animator.mixer.clipAction(new THREE.AnimationClip('outside action',1,[])).play();assert.throws(()=>animator.update(.1,state,false),/one ordinary weight1/);
 animator.dispose();dispose(root);
});

test('Game Idle to Angela Spell1 uses source queued fade and preserves channels after Idle contribution ends',async()=>{
 const hero='angela',f=await fixture(hero,['Idle','Run','Spell1']);
 const roots=Array.from({length:2},()=>createNativeHeroRig(f.rig,new THREE.MeshBasicMaterial()));
 const animator=new NativeHeroAnimator(roots[0],{clips:f.clips,legacy:{hero,clips:f.raw}}),reference=createNativeLegacyPosePlayer(roots[1],hero);
 animator.update(.63,{...state,heroId:hero},false);reference.sample(f.raw.get('Idle'),.63);
 const source=f.raw.get('Spell1'),idle=f.raw.get('Idle');
 const entry=nativeAngelaS1QueuedLegacyEntry({ordinaryLegacyControllerTopRequestAdmitted:true,onlyIdlePredecessorAdmitted:true,noDeferredStart:true,effectiveSkinKey:14200,resolvedClipLengthSeconds:source.clip.stop-source.clip.start,unchangedEventDurationMs:1066,originalSpell1UnityLayer:0,previousIdleUnityLayer:0});
 let idleWeight={enabled:true,weight:1,fading:true,targetWeight:0,velocity:entry.initialIdleWeightVelocity,disableOnStrictOvershoot:true};
 let spellWeight={enabled:true,weight:0,fading:true,targetWeight:1,velocity:entry.initialQueuedWeightVelocity,disableOnStrictOvershoot:false};
 let clock=.63,idleTime=.63;
 const clockAdmission={ordinaryUninterruptedQueuedS1Admitted:true,noClipTimeWritersOrCallbacks:true,verifiedSourceCurveSha256:source.curveSha256,currentPlaybackSpeed:entry.request.calculatedLegacyPlaySpeed};
 let clipClock=createNativeAngelaS1QueuedClock(clock,clockAdmission);
 const cast={...state,heroId:hero,animationSequence:1,animationName:'Spell1'};
 let preserved,sawRoundedClockDifference=false;
 for(const dt of [.031,.04,.08,.17]){
  animator.update(dt,cast,false);
  const next=clock+dt;idleWeight=stepNativeLegacyFadeWeight(idleWeight,clock,next);spellWeight=stepNativeLegacyFadeWeight(spellWeight,clock,next);
  idleTime=(idleTime+next-clock)%(idle.clip.stop-idle.clip.start);clock=next;clipClock=stepNativeAngelaS1QueuedClock(clipClock,clock,clockAdmission);
  const action=animator.mixer.existingAction(animator.clips.get('Spell1'));
  sawRoundedClockDifference ||= clipClock.wrappedClipTimeSeconds!==Math.fround(action.time);
  const result=reference.sampleAngelaIdleSpell1(idle,source,idle.clip.start+idleTime,clipClock.wrappedClipTimeSeconds,[
   {...idleWeight,layer:0,blendMode:0,mixingTransformCount:0,clip:idle.clip.source},
   {...spellWeight,layer:0,blendMode:0,mixingTransformCount:0,clip:source.clip.source},
  ]);
  assert.deepEqual(local(roots[0]),local(roots[1]));
  if(result.preserved.length){
   assert.equal(result.preserved.length,7,'Idle-only source-present channels become no-write');
   const values=result.preserved.map(p=>{let found;roots[0].traverse(o=>{if(o.userData.nativePathId===nativeLegacyPoseProfile.heroes.angela.nodes[p.path].pathId)found=p.attribute==='rotation'?o.quaternion.toArray():o[p.attribute].toArray();});return found;});
   if(preserved)assert.deepEqual(values,preserved,'no-write channels retain their last contributing Idle pose');
   preserved=values;
  }else assert.equal(result.poses.length,114,'fade includes seven Idle-only local channels');
 }
 assert.equal(sawRoundedClockDifference,true,'pose fixtures distinguish native staged clock from the old browser double increment');
 animator.play('Spell1');
 const explicit=animator.mixer.existingAction(animator.clips.get('Spell1'));
 assert.equal(explicit.getEffectiveTimeScale(),1,'default public play exits the conditional speed/fade even for the same clip');
 animator.update(.13,cast,false);reference.sample(idle,.13);
 assert.deepEqual(local(roots[0]),local(roots[1]),'default public playback clears one-shot policy and resumes ordinary Idle selection');
 animator.play('Run');animator.update(.13,cast,true);reference.sample(f.raw.get('Run'),.13);
 assert.deepEqual(local(roots[0]),local(roots[1]),'public clip change clears conditional entry and restores normal sampling');
 animator.dispose();roots.forEach(dispose);
});
