import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-angela-s1-clock';export * from './src/native-angela-s1-clock-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const p=JSON.parse(readFileSync('public'+m.NATIVE_ANGELA_S1_CLOCK_SOURCE.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const admission={ordinaryUninterruptedQueuedS1Admitted:true,noClipTimeWritersOrCallbacks:true,verifiedSourceCurveSha256:p.selectedClip.curveSha256,currentPlaybackSpeed:p.selectedClip.ordinaryPlaybackSpeed};
test('selected clock source/authenticated window and imports remain pinned',()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_ANGELA_S1_CLOCK_SOURCE.url)),m.NATIVE_ANGELA_S1_CLOCK_SOURCE.sha256);
 assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);
 for(const d of p.helperImports)assert.equal(sha(readFileSync(d.path)),d.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.equal(p.selectedClip.sourceEventCount,0);assert.equal(p.wrapDispatch.selectedTarget,'0x13a7628');
 assert.equal(p.speedSetterFixture.nativeEffective50,p.selectedClip.ordinaryPlaybackSpeed);
 assert.equal(p.speedSetterFixture.wrap8NoAutoStopBound54,'+Infinity');
 assert.equal(p.emulation.calleeStubs,0);assert.equal(p.admission.nativeCadence,false);
});
test('fresh entry timestamp and exact first update semantics match complete native initializer/update',()=>{
 for(const f of p.initializerFixtures){const c=m.createNativeAngelaS1QueuedClock(f.entrySampleClockSeconds,admission);assert.equal(c.lastSampleClockSeconds,f.nativeLastClock);assert.equal(c.unwrappedClipTimeSeconds,f.nativeUnwrapped);assert.equal(c.wrappedClipTimeSeconds,f.nativeWrapped);}
 const c=m.createNativeAngelaS1QueuedClock(.63,admission);
 assert.equal(m.stepNativeAngelaS1QueuedClock(c,.63,admission).unwrappedClipTimeSeconds,0);
 const later=m.stepNativeAngelaS1QueuedClock(c,.63+1/60,admission);
 assert.ok(later.unwrappedClipTimeSeconds>0);
 assert.notEqual(later.unwrappedClipTimeSeconds,(1/60)*admission.currentPlaybackSpeed,'native per-step rounded increment replaces browser double multiplication');
});
test('all complete native clock fixtures match exact Float32 increments, double accumulation and wrap8 endpoints',()=>{
 assert.equal(p.fixtures.length,88);
 for(const f of p.fixtures){const actual=m.stepNativeAngelaS1QueuedClock(f.before,f.currentSampleClockSeconds,admission);assert.equal(actual.lastSampleClockSeconds,f.nativeLastClock,`${f.label}/${f.index}`);assert.equal(actual.unwrappedClipTimeSeconds,f.nativeUnwrapped,`${f.label}/${f.index} unwrapped`);assert.equal(actual.wrappedClipTimeSeconds,f.nativeWrapped,`${f.label}/${f.index} wrapped`);assert.equal(f.nativeFlags&2,2,'wrap8 clock update stays enabled beyond displayed stop');}
 const exact=p.fixtures.find(x=>x.label==='exact-upper-bound'&&x.index===0),over=p.fixtures.find(x=>x.label==='exact-upper-bound'&&x.index===1);
 assert.equal(m.stepNativeAngelaS1QueuedClock(exact.before,exact.currentSampleClockSeconds,admission).aboveUpperClamp,false);
 assert.equal(m.stepNativeAngelaS1QueuedClock(over.before,over.currentSampleClockSeconds,admission).aboveUpperClamp,true);
 const rounded=p.fixtures.find(x=>x.label==='rounded-before-stop'),r=m.stepNativeAngelaS1QueuedClock(rounded.before,rounded.currentSampleClockSeconds,admission);
 assert.equal(r.atDisplayedUpperEndpoint,true);assert.equal(r.aboveUpperClamp,false);
 const under=p.fixtures.find(x=>x.label==='underflow'&&x.index===0),u=m.stepNativeAngelaS1QueuedClock(under.before,under.currentSampleClockSeconds,admission);
 assert.equal(u.incrementApplied,false);assert.equal(u.lastSampleClockSeconds,under.currentSampleClockSeconds);
 const long=p.fixtures.filter(x=>x.label==='long').at(-1);assert.ok(long.nativeUnwrapped>p.selectedClip.stop);assert.equal(long.nativeWrapped,p.selectedClip.stop);
});
test('alternate callbacks/clip/speed and invalid clock histories cannot acquire admission',()=>{
 for(const change of [{ordinaryUninterruptedQueuedS1Admitted:false},{noClipTimeWritersOrCallbacks:false},{verifiedSourceCurveSha256:'0'.repeat(64)},{currentPlaybackSpeed:1},{currentPlaybackSpeed:Infinity}])assert.throws(()=>m.createNativeAngelaS1QueuedClock(0,{...admission,...change}));
 const c=m.createNativeAngelaS1QueuedClock(1,admission);
 for(const [clock,now]of [[c,.9],[c,Infinity],[{...c,wrappedClipTimeSeconds:.3},1.1],[{...c,unwrappedClipTimeSeconds:-1},1.1],[c,1e308]])assert.throws(()=>m.stepNativeAngelaS1QueuedClock(clock,now,admission));
});
