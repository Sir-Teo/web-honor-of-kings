import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-child-action-schedule';export * from './src/native-child-action-schedule-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync('public'+m.NATIVE_CHILD_ACTION_SCHEDULE_SOURCE.url));
const good={contextInitializerMode:1,supportedContextInitializerAndNoLaterOverwriteAdmitted:true,freshChildActionCreatedInsideCurrentManagerSnapshot:true,noReentrantOrExtraManagerPassAdmitted:true,spawnImmediateFlag:false,frameDeltaMs:66};
test('source gate/reset stores, original immutable dependencies and fixed manager-pass fixtures authenticate',()=>{
 assert.equal(sha(readFileSync('public'+m.NATIVE_CHILD_ACTION_SCHEDULE_SOURCE.url)),m.NATIVE_CHILD_ACTION_SCHEDULE_SOURCE.sha256);assert.equal(sha(readFileSync(p.helper.path)),p.helper.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 for(const f of p.storeFixtures){assert.equal(f.beforeByteD72,165);assert.equal(f.afterByteD72,0);}
 for(const f of p.snapshotFixtures)assert.equal(f.actionUpdateDispatchReached,f.freshChildIndex<f.snapshotCount74);
 assert.ok(p.snapshotFixtures.some(x=>x.currentMapCount9c>x.snapshotCount74&&!x.actionUpdateDispatchReached));assert.equal(p.emulation.calleeStubs,0);
});
test('omittedfalse waits for next manager pass, independent of supported raw initializer mode',()=>{
 for(const mode of [0,1,2,4]){
  const r=m.nativeChildActionSchedule({...good,contextInitializerMode:mode});assert.equal(r.contextImmediateOverride,false);assert.equal(r.initializationUpdateRequested,false);assert.equal(r.initializationUpdateDeltaMs,0);assert.equal(r.normalUpdateInCurrentManagerSnapshot,false);assert.equal(r.earliestNormalUpdate,'next-manager-pass');assert.equal(r.nextPassEqualsNextRenderedFrameAdmitted,false);assert.equal(r.absoluteInputToImpactMs,null);
 }
 const r=m.nativeChildActionSchedule({...good,spawnImmediateFlag:true,frameDeltaMs:33});assert.equal(r.initializationUpdateRequested,true);assert.equal(r.initializationUpdateDeltaMs,33);assert.equal(r.normalUpdateInCurrentManagerSnapshot,false);
 assert.equal(p.admission.ordinaryPvpRawModeName,false);assert.equal(p.admission.activeContextD72,false);
});
test('unknown mode, overwritten context, reused/outside-snapshot action and extra passes are rejected',()=>{
 assert.throws(()=>m.nativeChildActionSchedule({...good,contextInitializerMode:3}));assert.throws(()=>m.nativeChildActionSchedule({...good,supportedContextInitializerAndNoLaterOverwriteAdmitted:false}));assert.throws(()=>m.nativeChildActionSchedule({...good,freshChildActionCreatedInsideCurrentManagerSnapshot:false}));assert.throws(()=>m.nativeChildActionSchedule({...good,noReentrantOrExtraManagerPassAdmitted:false}));assert.throws(()=>m.nativeChildActionSchedule({...good,frameDeltaMs:16.5}));
});
