import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{BrowserAngelaRCooldownLifecycle as R}from'./src/browser-angela-r-cooldown-lifecycle';export{BrowserHeroCooldowns as CD}from'./src/browser-hero-cooldowns';export{NATIVE_ANGELA_R_LIFECYCLE_SOURCE as S,NATIVE_ANGELA_R_LIFECYCLE_PROFILE as P}from'./src/native-angela-r-lifecycle-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {R,CD,S,P}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const admission={unchanged14230U1AndUnitActionRate:true,validActor0Slot3AndCurrentBase14230:true,ordinaryNoLoopDependencyOrReentrantActionCallbacks:true,successfulConfigLookupsAndNonmutatingNotifications:true};
const clocks=Array.from({length:3},()=>({flag10:0,flag11:0,rateCount:0,rateValue:10000}));
function fixture(){const r=new R(admission),cd=new CD([14210,14220,14230],[5000,10000,25000]),events=[];
 const host={startCooldown:request=>cd.startFromSourceRequest(2,request),cooldownReady:()=>cd.state(2).ready,onEvent:event=>events.push(event)};
 assert.equal(r.accept('actor@1'),true);return{r,cd,host,events,frame(delta=66){r.advanceActions(delta,host);cd.advanceActors(delta,clocks);r.advanceActors(delta,host);}};
}
function actionTo(f,local){while(f.r.inspect().root.currentMs<local)f.r.advanceActions(Math.min(1000,local-f.r.inspect().root.currentMs),f.host);}
test('R lifecycle profile retains exact independent source proofs and regenerates',()=>{
 for(const d of S.dependencies)assert.equal(createHash('sha256').update(readFileSync('public'+d.url)).digest('hex'),d.sha256);
 assert.deepEqual([P.declaredRootMs,P.effectMs,P.abortBoundaryMs,P.stopCooldownTrack],[3750,3300,500,37]);
 const path='src/native-angela-r-lifecycle-profile.ts',before=readFileSync(path),run=spawnSync('python3',['tools/reference/build_angela_r_lifecycle_profile.py'],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);assert.deepEqual(readFileSync(path),before);
});
test('ordinary R starts replacement on positive Action, recovers after3300 Actor ms and restarts CD at same-pass natural stop',()=>{
 const f=fixture();f.r.advanceActions(0,f.host);assert.equal(f.r.inspect().activations,0);assert.equal(f.cd.state(2).remainingMs,0);
 for(let i=0;i<50;i++)f.frame();let s=f.r.inspect();assert.equal(s.root.currentMs,3300);assert.equal(s.change.remainingMs,0);assert.equal(s.change.active,true);assert.equal(f.cd.state(2).ready,true);
 f.frame();s=f.r.inspect();assert.equal(s.change.remainingMs,-66);assert.equal(s.change.active,false);assert.equal(s.change.preferredSkillId,14230);assert.equal(f.cd.state(2).remainingMs,25000,'recovery CD does not consume the earlier Actor tick again');
 for(let i=0;i<5;i++)f.frame();assert.equal(f.r.inspect().root.currentMs,3696);assert.equal(f.cd.state(2).remainingMs,24670);
 f.r.advanceActions(66,f.host);s=f.r.inspect();assert.equal(s.root.currentMs,3750);assert.equal(s.root.requestedMs,3762);assert.equal(s.root.stopped,true);assert.equal(s.cooldownRequests,2);assert.equal(f.cd.state(2).remainingMs,25000);
 assert.deepEqual(f.events.at(-1),{kind:'root-stopped',drain:'post',stopTrackExecuted:true});f.cd.advanceActors(66,clocks);f.r.advanceActors(66,f.host);assert.equal(f.cd.state(2).remainingMs,24934);
});
test('component composes all11 original native manager queue fixtures without shifting post-drain to a later pass',()=>{
 const source=JSON.parse(readFileSync('public/reference/native-combat/angela-r-queued-stop.json'));
 for(const native of source.fixtures){const f=fixture();actionTo(f,native.previous);f.events.length=0;
  if(native.kind==='prequeued')f.r.requestPreparedActionStop(native.incomingReasonBeforeQueue,true,f.host);
  if(native.managerEnabled)f.r.advanceActions(native.inputDelta,f.host);
  const s=f.r.inspect(),triggered=native.events.some(e=>e.kind==='track37-event-entry');
  assert.equal(s.root.currentMs,native.current148);assert.equal(s.root.allowStopTracks,!!native.flag23a);assert.equal(s.root.stopQueued,native.queueCountAfter>0);
  assert.equal(f.events.some(e=>e.kind==='cooldown-start'&&e.phase==='root-stop'),triggered);
  const forced=native.events.find(e=>e.kind==='ActionStop-entry'&&e.forcedW1===1);
  if(forced)assert.equal(f.events.find(e=>e.kind==='root-stopped').drain,forced.phase==='post-action-drain'?'post':'pre');
 }
});
test('independent unit and shared CD compose every original Slot clock-order fixture including exact0 and paused update',()=>{
 const source=JSON.parse(readFileSync('public/reference/native-combat/skill-slot-clock-order.json'));
 for(const native of source.fixtures){const f=fixture();f.r.advanceActions(1,f.host);let remaining=3300;
  while(remaining>native.changeRemainingBefore){const d=Math.min(1000,remaining-native.changeRemainingBefore);f.r.advanceActors(d,f.host);remaining-=d;}
  f.r.installPreparedPause(native.paused,true);f.cd.installPreparedState(2,native.before,true);f.events.length=0;
  f.cd.advanceActors(native.deltaMs,clocks);f.r.advanceActors(native.deltaMs,f.host);
  assert.equal(f.r.inspect().change.remainingMs,native.changeRemainingAfter);assert.equal(f.r.inspect().change.active,native.activeAfter);assert.deepEqual(f.cd.state(2),native.after);
 }
});
test('same-slot cancel at501 queues old root before recovery, rejects new execution, then resets CD in next pre-drain',()=>{
 const f=fixture();f.r.advanceActions(500,f.host);assert.equal(f.r.requestSameSlot3(f.host).outcome,'forbidden');assert.equal(f.cd.state(2).ready,true);
 f.r.advanceActions(1,f.host);const result=f.r.requestSameSlot3(f.host);assert.equal(result.outcome,'rejected-after-abort');assert.equal(f.cd.state(2).remainingMs,25000);
 assert.deepEqual(result.events.map(e=>e.kind),['stop-queued','preferred-installed','cooldown-start','recovery','combo']);assert.equal(f.r.inspect().root.contextActionAttached,false);assert.equal(f.r.inspect().root.stopped,false);
 assert.equal(f.r.requestSameSlot3(f.host).outcome,'no-current-action');f.cd.advanceActors(66,clocks);assert.equal(f.cd.state(2).remainingMs,24934);
 const events=f.r.advanceActions(66,f.host);assert.deepEqual(events.at(-1),{kind:'root-stopped',drain:'pre',stopTrackExecuted:true});assert.equal(f.r.inspect().root.currentMs,501);assert.equal(f.cd.state(2).remainingMs,25000);
});
test('cache changes before each source request are consumed without an accept-time snapshot',()=>{
 const f=fixture();for(let i=0;i<50;i++)f.frame();f.cd.refreshCalculatedCache(2,23125);f.frame();assert.equal(f.cd.state(2).remainingMs,23125);
 f.cd.refreshCalculatedCache(2,20812);for(let i=0;i<5;i++)f.frame();assert.equal(f.cd.state(2).remainingMs,22795);f.r.advanceActions(66,f.host);assert.equal(f.cd.state(2).remainingMs,20812);assert.equal(f.cd.state(2).totalMs,20812);
});
test('root stopping does not synthesize replacement recovery or self-effect cleanup',()=>{
 const f=fixture();actionTo(f,3750);assert.equal(f.r.inspect().root.stopped,false);assert.equal(f.r.inspect().change.remainingMs,3300);
 const events=f.r.advanceActions(1,f.host);assert.equal(f.r.inspect().root.stopped,true);assert.equal(f.r.inspect().change.active,true);assert.equal(events.some(e=>e.kind==='recovery'),false);
 f.cd.advanceActors(3301,clocks);f.r.advanceActors(3301,f.host);assert.equal(f.r.inspect().change.active,false);assert.equal(f.cd.state(2).remainingMs,25000);assert.equal(f.r.inspect().cooldownRequests,2);
});
test('reason1 suppresses stop-only CD through forced reason0 drain without declaring a death/refund policy',()=>{
 const f=fixture();f.r.advanceActions(100,f.host);f.r.requestPreparedActionStop(1,true,f.host);const events=f.r.advanceActions(66,f.host);
 assert.deepEqual(events,[{kind:'root-stopped',drain:'pre',stopTrackExecuted:false}]);assert.equal(f.cd.state(2).ready,true);assert.equal(f.r.inspect().change.active,true);
 f.r.advanceActors(3301,f.host);assert.equal(f.cd.state(2).ready,false);assert.equal(f.cd.state(2).remainingMs,25000);
});
test('later readytrue execution remains an explicit boundary and unadmitted inputs are rejected',()=>{
 const f=fixture();f.r.advanceActions(501,f.host);const result=f.r.requestSameSlot3({...f.host,cooldownReady:()=>true});assert.equal(result.outcome,'execution-boundary');assert.equal(f.r.inspect().change.preferredSkillId,14230);
 assert.throws(()=>new R({...admission,successfulConfigLookupsAndNonmutatingNotifications:false}));assert.throws(()=>f.r.advanceActions(1001,f.host));assert.throws(()=>f.r.requestPreparedActionStop(1,false,f.host));assert.throws(()=>f.r.installPreparedPause(true,false));assert.throws(()=>f.r.accept(''));
});
