import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const raw=await readFile('public/reference/native-combat/hou-yi-s2-hit-policy.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
const bundle=await build({entryPoints:['src/native-hou-yi-s2-hit-policy.ts','src/native-hou-yi-s2.ts'],bundle:true,write:false,format:'esm',platform:'node',outdir:'unused'});
const modules=await Promise.all(bundle.outputFiles.map(f=>import(`data:text/javascript;base64,${Buffer.from(f.text).toString('base64')}`))),api=modules.find(m=>m.advanceNativeHouYiS2HitClock),profile=modules.find(m=>m.NATIVE_HOU_YI_S2_PROFILE).NATIVE_HOU_YI_S2_PROFILE;
test('corrected authoritative API distinguishes omitted query66 from authored per-target300',async()=>{
 assert.equal(sha(raw),api.NATIVE_HOU_YI_S2_HIT_POLICY_PROOF.sha256);
 for(const [name,d]of Object.entries(p.dependencies))assert.equal(sha(await readFile(d.path)),d.sha256,name);
 assert.equal(profile.queryIntervalMs,66);assert.equal(profile.perTargetIntervalMs,300);assert.equal('triggerIntervalMs'in profile,false);
 assert.equal(profile.hitPolicyCorrection.historicalTriggerIntervalLabelWithdrawn,true);
 assert.equal(profile.hitPolicyCorrection.proof.sha256,sha(raw));assert.match(p.supersedes.incorrectField,/triggerIntervalMs=300/);
 assert.deepEqual(p.defaults.capturedWords,[66,0,30,0]);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
test('all shared original component clock fixtures preserve first/late/backlog/eligibility semantics',()=>{
 for(const fixture of p.clockFixtures){let state=api.createNativeHouYiS2HitClock();
  for(const [i,update]of fixture.updates.entries()){
   const out=api.advanceNativeHouYiS2HitClock(state,500+update.relativeMs,update.eligible),want=fixture.results[i];state=out.state;
   assert.equal(out.workerInvoked,want.workerInvoked);assert.equal(state.accumulatorMs,want.accumulatorAfter);assert.equal(state.previousRelativeMs,want.previousAfter);
  }
 }
});
test('inclusive endpoint may update; whole-window overshoot and leave do not force final query',()=>{
 let s=api.createNativeHouYiS2HitClock();const first=api.advanceNativeHouYiS2HitClock(s,700,true);assert.equal(first.workerInvoked,true);assert.equal(first.relativeEventMs,200);
 const ended=api.advanceNativeHouYiS2HitClock(first.state,701,true);assert.equal(ended.workerInvoked,false);assert.equal(ended.state.ended,true);
 const crossed=api.advanceNativeHouYiS2HitClock(s,701,true);assert.equal(crossed.workerInvoked,false,'enter-before-endcheck does not imply component update');
 assert.equal(api.advanceNativeHouYiS2HitClock(s,499,true).workerInvoked,false);
});
test('accepted target history rejects repeat per component while independent inner context remains eligible',()=>{
 for(const f of p.historyFixtures.filter(f=>f.eventRelativeMs<=200)){
  const history=f.lastAcceptedRelativeMs===null?null:{lastAcceptedRelativeMs:f.lastAcceptedRelativeMs,acceptedCount:f.acceptedCount};
  assert.equal(api.nativeHouYiS2TargetHistoryRejects(history,f.eventRelativeMs),f.intervalReject||f.countReject);
 }
 const outer={lastAcceptedRelativeMs:0,acceptedCount:1};assert.equal(api.nativeHouYiS2TargetHistoryRejects(outer,198),true);assert.equal(api.nativeHouYiS2TargetHistoryRejects(null,198),false,'separate inner history has no fabricated outer entry');
 assert.throws(()=>api.nativeHouYiS2TargetHistoryRejects(outer,201));
});
