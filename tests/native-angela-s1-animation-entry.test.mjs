import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-angela-s1-animation-entry';export * from './src/native-angela-s1-animation-entry-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const p=JSON.parse(readFileSync('public'+m.NATIVE_ANGELA_S1_ANIMATION_ENTRY_SOURCE.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const input={ordinaryLegacyControllerTopRequestAdmitted:true,onlyIdlePredecessorAdmitted:true,noDeferredStart:true,effectiveSkinKey:14200,resolvedClipLengthSeconds:1.133333444595337,unchangedEventDurationMs:1066,originalSpell1UnityLayer:0,previousIdleUnityLayer:0};
test('entry proof pins prior timing contract and exact queued/controller/engine bindings',()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_ANGELA_S1_ANIMATION_ENTRY_SOURCE.url)),m.NATIVE_ANGELA_S1_ANIMATION_ENTRY_SOURCE.sha256);
 assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.deepEqual(p.metadataBinding.virtualMethods.map(x=>x.slot),[54,54]);
 assert.equal(p.metadataBinding.UnityWrapModeFields.find(x=>x.name==='ClampForever').value,8);
 assert.equal(p.unityIcallRegistration.find(x=>x.name==='UnityEngine.Animation::CrossFadeQueued').functionRva,'0xa32d8c');
 assert.equal(p.admission.currentNativeControllerChosen,false);
});
test('same-layer fresh entry fade requests match complete independent ARM64 CrossFade kernel fixtures',()=>{
 assert.equal(p.emulation.calleeStubs,0);assert.equal(p.emulation.nativeTargetCalls,0);
 for(const f of p.fixtures){
  const r=m.nativeAngelaS1QueuedLegacyEntry({...input,originalSpell1UnityLayer:f.targetUnityLayer,previousIdleUnityLayer:f.idleUnityLayer});
  assert.equal(r.engineFadeSeconds,f.engineFadeSeconds);
  assert.equal(r.initialQueuedWeightVelocity,f.nativeTargetFadeVelocity);
  assert.equal(r.initialIdleWeightVelocity,f.nativeIdleFadeVelocity);
  assert.equal(f.nativeTargetTimeAfterCrossFade,f.targetInitialUnwrappedSeconds,'kernel itself must not be mistaken for fresh allocation reset');
 }
 const r=m.nativeAngelaS1QueuedLegacyEntry(input);
 assert.equal(r.engineCall,'CrossFadeQueued');assert.equal(r.queueMode,2);assert.equal(r.playMode,0);
 assert.equal(r.controllerRequestPriority,1);assert.equal(r.queuedUnityLayer,0);assert.equal(r.queuedWrapMode,8);
 assert.equal(r.initialQueuedUnwrappedTimeSeconds,0);assert.equal(r.reusesOriginalSpell1Clock,false);
 assert.equal(r.actualNativeControllerChosen,false);assert.equal(r.blendUpdateClockAdmitted,false);assert.equal(r.returnToIdleAdmitted,false);
});
test('unknown controller/priority/delay/skin/layer inputs cannot acquire entry admission',()=>{
 for(const change of [{ordinaryLegacyControllerTopRequestAdmitted:false},{onlyIdlePredecessorAdmitted:false},{noDeferredStart:false},{effectiveSkinKey:14210},{unchangedEventDurationMs:1000},{originalSpell1UnityLayer:NaN},{previousIdleUnityLayer:.5},{originalSpell1UnityLayer:2147483648},{resolvedClipLengthSeconds:10000},{resolvedClipLengthSeconds:0.000001}])assert.throws(()=>m.nativeAngelaS1QueuedLegacyEntry({...input,...change}));
});
