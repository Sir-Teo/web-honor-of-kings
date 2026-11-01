import test from 'node:test';
import {assertSourceBinding} from './helpers/source-history.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-angela-s1-run-transition';export * from './src/native-angela-s1-run-transition-profile';export {nativeLegacyPoseProfile} from './src/native-legacy-pose-profile';export {sampleNativeSourceAnimation} from './src/native-source-animation';export {blendNativeLegacyLocalChannel} from './src/native-legacy-crossfade';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync('public'+m.NATIVE_ANGELA_S1_RUN_TRANSITION_SOURCE.url));
const profile=m.nativeLegacyPoseProfile.heroes.angela;
const load=name=>{const entry=profile.clips.find(x=>x.name===name);return{entry,clip:JSON.parse(readFileSync('public/assets/native/heroes/source-animations/'+entry.sourceCurveFile))};};
const run=load('Run'),spell=load('Spell1');
const target={rootTransform:profile.rootTransform,nodes:Object.entries(profile.nodes).map(([path,source])=>({path,source}))};
function admission(rw,sw){
 const states=profile.clips.map(x=>({enabled:x.name==='Run',weight:x.name==='Run'?rw:0,layer:0,blendMode:0,mixingTransformCount:0,clip:x.source}));
 states.push({enabled:true,weight:sw,layer:0,blendMode:0,mixingTransformCount:0,clip:spell.clip.source});
 return {states,completeStateList:true,alreadyWrappedAbsoluteClipTimes:true,conditionalSameLayerControllerPathAdmitted:true,originalRunSurvivesEarlierMovementTracksAdmitted:true,verifiedRunCurveSha256:run.entry.sourceCurveSha256,verifiedSpell1CurveSha256:spell.entry.sourceCurveSha256};
}
test('post-earlier-track proof pins exact source/default stores and complete queue-removal fixtures, without admitting moving-cast arbitration',async()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_ANGELA_S1_RUN_TRANSITION_SOURCE.url)),m.NATIVE_ANGELA_S1_RUN_TRANSITION_SOURCE.sha256);
 assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);
 for(const d of p.helperImports)await assertSourceBinding(d);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.equal(p.admission.ordinaryMovingCastRetainsRun,false);assert.equal(p.admission.earlierMovementCallbackEffects,false);
 assert.equal(p.earlierTrackContract.stopMoveDefault,true);assert.equal(p.earlierTrackContract.clearMoveAnimationDefault,false);
 assert.equal(p.fixtures.defaultStoreSubset.stopMove,true);assert.equal(p.fixtures.defaultStoreSubset.clearMoveAnimation,false);
 assert.equal(p.emulation.calleeStubs,0);assert.equal(p.fixtures.originalStateQueueRemoval.length,4);
 for(const f of p.fixtures.originalStateQueueRemoval){assert.equal(f.allComponentArrayAndStateBytesUnchanged,true);assert.equal(f.originalRunFlags&256,0);assert.equal(f.result,1);}
});
const entry={ordinaryLegacyControllerTopRequestAdmitted:true,originalRunSurvivesEarlierMovementTracksAdmitted:true,onlyOriginalRunPredecessorAdmitted:true,noDeferredStart:true,effectiveSkinKey:14200,resolvedClipLengthSeconds:spell.clip.stop,unchangedEventDurationMs:1066,originalSpell1UnityLayer:0,previousRunUnityLayer:0};
test('conditional entry separates priority from source Unity layer and rejects earlier-track/alternate predecessor admission',()=>{
 const e=m.nativeAngelaS1RunQueuedLegacyEntry(entry);
 assert.equal(e.controllerRequestPriority,1);assert.equal(e.ordinaryRunRequestPriority,0);assert.equal(e.queuedUnityLayer,0);assert.equal(e.engineCall,'CrossFadeQueued');assert.equal(e.queueMode,2);assert.equal(e.playMode,0);
 assert.equal(e.request.calculatedLegacyPlaySpeed,1.063164472579956);assert.equal(e.initialQueuedUnwrappedTimeSeconds,0);assert.equal(e.initialQueuedWeightVelocity,-e.initialRunWeightVelocity);
 for(const x of [{originalRunSurvivesEarlierMovementTracksAdmitted:false},{onlyOriginalRunPredecessorAdmitted:false},{ordinaryLegacyControllerTopRequestAdmitted:false},{noDeferredStart:false},{previousRunUnityLayer:1},{effectiveSkinKey:14207}])assert.throws(()=>m.nativeAngelaS1RunQueuedLegacyEntry({...entry,...x}));
});
test('actual Run/Spell1 masks blend 113 source-present channels then preserve six toes; pelvis position never writes',()=>{
 assert.equal(p.runOnlyBindings.length,9);assert.equal(p.runOnlyBindings.filter(x=>x.sourceNodePresent).length,6);assert.equal(p.spellOnlyBindings.length,0);
 for(const [rw,sw]of [[1,0],[.5,.5],[.00010001,.9999]]){
  const r=m.sampleNativeAngelaRunSpell1Crossfade(run.clip,spell.clip,.25,.5,target,admission(rw,sw));assert.equal(r.poses.length,113);assert.equal(r.preserved.length,0);assert.equal(r.skipped.length,3);
  assert.ok(!r.poses.some(x=>x.path==='Bip001/Bip001 Pelvis'&&x.attribute==='position'));
 }
 for(const rw of [0,Math.fround(.0001)]){
  const r=m.sampleNativeAngelaRunSpell1Crossfade(run.clip,spell.clip,.25,.5,target,admission(rw,1));assert.equal(r.poses.length,107);assert.equal(r.preserved.length,6);assert.equal(r.skipped.length,3);
  assert.ok(r.preserved.every(x=>x.path.includes('Toe0')));
 }
 const r=m.sampleNativeAngelaRunSpell1Crossfade(run.clip,spell.clip,.25,.5,target,admission(.5,.5));
 const a=m.sampleNativeSourceAnimation(run.clip,.25),s=m.sampleNativeSourceAnimation(spell.clip,.5);
 const head=r.poses.find(x=>x.path.endsWith('Bip001 Head')&&x.attribute==='rotation');assert.ok(head);
 const channels=[a,s].map(x=>x.channels.find(c=>c.path===head.path&&c.attribute===head.attribute));
 assert.deepEqual(head.values,m.blendNativeLegacyLocalChannel('rotation',channels.map(x=>({enabled:true,weight:.5,values:x.values}))));
});
test('sampler rejects absent boundary, competing Idle, mixing, mismatched source identity and unwrapped times',()=>{
 const good=admission(.5,.5);
 for(const bad of [{...good,originalRunSurvivesEarlierMovementTracksAdmitted:false},{...good,verifiedRunCurveSha256:'0'.repeat(64)},{...good,states:good.states.map(x=>({...x,enabled:x.clip.pathId===profile.clips.find(c=>c.name==='Idle').source.pathId||x.enabled}))},{...good,states:good.states.map(x=>({...x,mixingTransformCount:x.enabled?1:0}))},{...good,completeStateList:false}])assert.throws(()=>m.sampleNativeAngelaRunSpell1Crossfade(run.clip,spell.clip,.25,.5,target,bad));
 assert.throws(()=>m.sampleNativeAngelaRunSpell1Crossfade(run.clip,spell.clip,10,.5,target,good));
});
