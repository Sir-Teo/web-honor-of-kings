import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-angela-s1-animation';export * from './src/native-angela-s1-animation-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const p=JSON.parse(readFileSync('public'+m.NATIVE_ANGELA_S1_ANIMATION_SOURCE.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const request=length=>m.nativeAngelaS1LegacyRequest({ordinaryLegacyPathAdmitted:true,effectiveSkinKey:14200,resolvedClipLengthSeconds:length,unchangedEventDurationMs:1066});
test('conditional animation request pins source, defaults, all authored skin tracks and retained source clip',()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_ANGELA_S1_ANIMATION_SOURCE.url)),m.NATIVE_ANGELA_S1_ANIMATION_SOURCE.sha256);
 assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.equal(sha(readFileSync('public'+p.retainedSourceClip.url)),p.retainedSourceClip.sha256);
 assert.deepEqual(p.sourceProgram.tracks.map(t=>t.index),[5,6,17,18,19]);
 assert.equal(p.defaults.layer,1);assert.equal(p.defaults.applyActionSpeed,true);assert.equal(p.selectedOrdinaryOverrides.applyActionSpeed,false);
 assert.equal(p.admission.currentControllerLegacyBranch,false);assert.equal(p.admission.returnToIdle,false);
});
test('exact Float32 event/window arithmetic matches independent complete native managed ARM64 executions',()=>{
 assert.equal(p.emulation.calleeStubs,0);assert.equal(p.emulation.nativeTargetCalls,0);
 for(const fixture of p.fixtures){
  const r=request(fixture.clipLengthSeconds);
  assert.equal(r.nativeEventLengthSeconds,fixture.nativeEventSeconds);
  assert.equal(r.calculatedLegacyPlaySpeed,fixture.hostArm64CalculatedSpeed);
  assert.equal(r.applyActionSpeed,false);
 }
 const selected=request(p.retainedSourceClip.stop-p.retainedSourceClip.start);
 assert.equal(selected.calculatedLegacyPlaySpeed,1.063164472579956);
 assert.equal(selected.crossFadeSeconds,Math.fround(.15));assert.equal(selected.requestedLayer,1);
 assert.equal(selected.startActionMs,0);assert.equal(selected.durationActionMs,1066);
 assert.equal(selected.setNormalizeTime,false);assert.equal(selected.actualStateClockAdmitted,false);assert.equal(selected.returnToIdleAdmitted,false);
});
test('helper rejects unadmitted action routes, alternate skin, changed duration and invalid clip windows',()=>{
 const input={ordinaryLegacyPathAdmitted:true,effectiveSkinKey:14200,resolvedClipLengthSeconds:1,unchangedEventDurationMs:1066};
 for(const alter of [{ordinaryLegacyPathAdmitted:false},{effectiveSkinKey:14207},{unchangedEventDurationMs:1000},{resolvedClipLengthSeconds:0},{resolvedClipLengthSeconds:-1},{resolvedClipLengthSeconds:Infinity},{resolvedClipLengthSeconds:NaN},{resolvedClipLengthSeconds:100000}])assert.throws(()=>m.nativeAngelaS1LegacyRequest({...input,...alter}));
});
