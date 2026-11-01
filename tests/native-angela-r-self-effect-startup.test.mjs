import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';
const bytes=await readFile('public/reference/native-combat/angela-r-self-effect-startup.json'),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
const bundled=await build({entryPoints:['src/native-angela-r-self-effect-startup.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const g={freshPreviousZeroUnchangedOrdinaryRootTrack5:true,successfulSelected142310ContextRequest:true,unitRate3300ChildAndNonmutatingCallbacks:true,actualFrameSynchr58Input:true};
test('R self-effect entry binds frozen row, original startup/runners and reproducible fixtures',async()=>{
 assert.equal(sha(bytes),api.NATIVE_ANGELA_R_SELF_EFFECT_STARTUP_SOURCE.sha256);
 for(const r of [...p.dependencies,...p.fixtureGenerators,p.generator])assert.equal(sha(await readFile(r.path)),r.sha256,r.path);
 for(const r of p.code){assert.equal(Buffer.from(r.bytesHex,'hex').length,r.length);assert.equal(sha(Buffer.from(r.bytesHex,'hex')),r.sha256);}
 const replay=spawnSync('/Users/teodev/Developer/hok-reference/.venv/bin/python',[p.generator.path],{encoding:'utf8'});assert.equal(replay.status,0,replay.stderr);assert.equal(JSON.parse(replay.stdout).sha256,sha(bytes));
 assert.equal(p.fixtures.length,12);assert.equal(p.combine.id,142310);assert.equal(p.combine.ageImmediateExecute,1);assert.equal(p.sourceDurationMs,3300);
});
test('prepared entry helper matches original parent and child runners with independent frame inputs',()=>{
 for(const f of p.fixtures){const input={freshRootCurrentMs:f.freshRootCurrentMs,fullFrameDeltaMs:f.fullFrameDeltaMs,validBuffActionHandle:f.validBuffActionHandle,levelD73Byte:f.levelD73Byte};assert.deepEqual(api.nativeAngelaRSelfEffectStartupPrepared(input,g),f.expected);}
 const separate=p.fixtures.find(f=>f.freshRootCurrentMs===1&&f.fullFrameDeltaMs===66);assert.equal(separate.expected.initialDeltaMs,66);
 const zero=p.fixtures.find(f=>f.freshRootCurrentMs===66&&f.fullFrameDeltaMs===0);assert.ok(zero.expected.effectContextRequested&&zero.expected.initialUpdate);assert.equal(zero.expected.initialStartZeroEventsEntered,false);
 const stale=p.fixtures.find(f=>!f.validBuffActionHandle);assert.ok(stale.expected.effectContextRequested);assert.equal(stale.expected.initialUpdate,false);
});
test('staged entry rejects unresolved source guards and clocks without claiming allocation or Game integration',()=>{
 const input={freshRootCurrentMs:66,fullFrameDeltaMs:66,validBuffActionHandle:true,levelD73Byte:0};
 for(const key of Object.keys(g))assert.throws(()=>api.nativeAngelaRSelfEffectStartupPrepared(input,{...g,[key]:false}),RangeError);
 for(const key of ['freshRootCurrentMs','fullFrameDeltaMs'])for(const value of [-1,.5,1001,NaN])assert.throws(()=>api.nativeAngelaRSelfEffectStartupPrepared({...input,[key]:value},g),RangeError);
 for(const value of [-1,256,.5])assert.throws(()=>api.nativeAngelaRSelfEffectStartupPrepared({...input,levelD73Byte:value},g),RangeError);
 assert.match(p.limits.join(' '),/do not change Game/);assert.ok(p.hostExecution.excluded.includes('Actual HitTrigger consumer/candidate dispatch'));assert.equal(p.hostExecution.targetCalls,0);
});
