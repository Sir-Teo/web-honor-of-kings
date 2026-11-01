import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const m=await compileSimulation("export*from'./native-minion-update';export*from'./native-minion-update-runtime-profile';export{NativeBtUpdateClock}from'./native-bt-update-clock';export{SimulationSession}from'../tools/interaction/simulation-session';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/update-defaults.json','utf8'));
const config=()=>({scenario:'minion-basic',hero:'arthur',seed:42,rank:1,spinTarget:'hero',minionKey:'166001:1'});
const ai=s=>s.report().minions.ai;
test('compact default binds original typed allocation, owner358 constructor and the selected numeric literal',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');
 assert.equal(m.NATIVE_MINION_AI_UPDATE_SOURCE.sha256,sha(await readFile('public/reference/native-minion-behavior/update-defaults.json')));
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code){const bytes=Buffer.from(c.bytesHex,'hex');assert.equal(bytes.length,c.length);assert.equal(sha(bytes),c.sha256);}
 for(const l of proof.literals)assert.equal(sha(Buffer.from(l.bytesHex,'hex')),l.sha256);
 assert.equal(m.NATIVE_MINION_AI_DEFAULT_PERIOD,2);assert.equal(proof.selectedPeriodOffset,32);assert.equal(proof.ownerFieldOffset,0x358);assert.equal(proof.inlineConfigOffset,0x46c);
 for(const [cell,target]of [['0x4b6c9c8','0x39c60a8'],['0x49fce90','0x3dcbbc8'],['0x4a20880','0x2b907e0'],['0x4bb75a0','0x3dcc1c0']])assert.equal(proof.dispatch[cell],target);
 const literal=Buffer.from(proof.literals.find(l=>l.rva==='0x102ce30').bytesHex,'hex');assert.equal(literal.readUInt32LE(),2);
 assert.ok(proof.limits.some(l=>l.includes('not treated as an initialized type name')));
});
test('74 original constructed-owner sessions preserve fresh default2, typed reuse, reference counts and explicit overrides',()=>{
 assert.equal(proof.fixtures.length,74);assert.equal(new Set(proof.fixtures.slice(0,31).map(f=>f.unitKey)).size,31);
 for(const f of proof.fixtures){const p=f.rootInitialization,first=Buffer.from(p.first.periodBlockHex,'hex'),second=Buffer.from(p.reused.periodBlockHex,'hex');
  assert.equal(first.length,100);assert.equal(first.readUInt32LE(32),2);assert.equal(second.readUInt32LE(32),p.reuseOverride??2);
  assert.equal(p.first.bound,true);assert.equal(p.reused.bound,true);assert.equal(p.first.refs,2);assert.equal(p.reused.refs,2);
  assert.deepEqual(p.firstEvents,['allocate','parent-constructor','period-constructor','config-init']);assert.deepEqual(p.reusedEvents,['config-init']);
  second.writeUInt32LE(2,32);assert.deepEqual(second,first);
 }
 assert.deepEqual([...new Set(proof.fixtures.map(f=>f.rootInitialization.typeIndex))].sort(),[0,1,2,3]);
 assert.deepEqual([...new Set(proof.fixtures.filter(f=>f.rootInitialization.reuseOverride!==null).map(f=>f.outerPeriod))].sort((a,b)=>a-b),[0,1,3,7,0xffffffff]);
});
test('2123 original agent updates match uint32 admission plus enabled/valid/force gates and original counter/post state',()=>{
 let updates=0;
 for(const f of proof.fixtures){const initial=f.initial,clock=new m.NativeBtUpdateClock(initial.currentD8,initial.lastE4,initial.admitted105);let force=false;
  for(const [i,s]of f.steps.entries()){
   const input=f.frames[i];force=input.force??force;const enabled=!input.disabled&&input.enabled!==false;
   const step=enabled&&input.valid!==false&&(force||m.nativeMinionFrameSelected(f.actorId,s.frame,f.outerPeriod));
   assert.equal(Number(step),s.treeCalls,JSON.stringify({actor:f.actorId,frame:s.frame,period:f.outerPeriod}));
   if(step){for(const g of s.gates){assert.equal(clock.canUpdate(g.period),g.result);assert.deepEqual(clock.inspect(),g.state);}clock.finishTreeStep();}
   if(enabled){clock.finishAgentUpdate();force=false;}
   assert.deepEqual(clock.inspect(),s.after);assert.equal(force,s.forceAfter);updates++;
  }
 }
 assert.equal(updates,2123);
});
test('counter5c advances before logic, so odd/even actor IDs alternate from logical frame1',async()=>{
 const prior=JSON.parse(await readFile('public/reference/native-combat/frame-synchr-schedule.json','utf8'));
 assert.deepEqual(prior.counterFixtures[0],{completed:0,logical:0,step:66,completedAfter:1,logicalAfter:66});
 assert.equal(m.nativeMinionFrameSelected(31,1,2),true);assert.equal(m.nativeMinionFrameSelected(32,1,2),false);
 assert.equal(m.nativeMinionFrameSelected(31,2,2),false);assert.equal(m.nativeMinionFrameSelected(32,2,2),true);
 assert.equal(m.nativeMinionFrameSelected(31,0xffffffe1,0),true);assert.equal(m.nativeMinionFrameSelected(31,0xffffffe0,0),false);
});
test('real paired Game steps use the constructor period while the inner gate still counts completed tree steps',()=>{
 const s=new m.SimulationSession(config());s.command('minion-target-pair');s.command('minion-ai-toggle');
 s.advance(1);assert.deepEqual(ai(s).agent,{lastFrame:1,period:2,treeStepped:true});assert.equal(ai(s).behavior.clock.currentD8,1);
 s.advance(1);assert.deepEqual(ai(s).agent,{lastFrame:2,period:2,treeStepped:false});assert.equal(ai(s).behavior.clock.currentD8,1);
 s.advance(4);assert.equal(s.report().minions.attacks.accepted,0);assert.equal(ai(s).behavior.clock.currentD8,3);
 s.advance(1);assert.equal(s.report().minions.attacks.accepted,1);assert.deepEqual(ai(s).behavior.clock,{currentD8:4,lastE4:4,admitted105:false});
 assert.equal(ai(s).agent.lastFrame,7);assert.equal(ai(s).behavior.chooseTargetCount,1);
 const even=new m.SimulationSession(config());even.minions.source.id=100;even.command('minion-target-pair');even.command('minion-ai-toggle');even.advance(7);assert.equal(even.report().minions.attacks.accepted,0);even.advance(1);assert.equal(even.report().minions.attacks.accepted,1);
});
test('skipped tree visits retain physical route movement and do not consume another waypoint',()=>{
 const s=new m.SimulationSession(config());s.command('minion-follow-route');s.advance(6);
 assert.equal(s.report().minions.route.waypointIndex,0);s.advance(1);assert.equal(s.report().minions.route.waypointIndex,1);
 const before={...s.minions.source.pos};s.advance(1);assert.notDeepEqual(s.minions.source.pos,before);assert.equal(s.report().minions.route.waypointIndex,1);
 assert.equal(ai(s).agent.treeStepped,false);assert.equal(ai(s).behavior.clock.currentD8,4);
});
test('one deferred Actor flush advances its epoch while paused; suppressed calls do not advance it',()=>{
 const s=new m.SimulationSession(config());s.command('minion-target-pair');s.command('minion-ai-toggle');
 assert.equal(s.game.updateNativeLogic(66),true);assert.equal(s.game.actorDecisionFrame,0);s.game.paused=true;
 assert.equal(s.game.updateNativeActors(66),true);assert.equal(s.game.actorDecisionFrame,1);assert.equal(ai(s).behavior.clock.currentD8,1);
 assert.equal(s.game.updateNativeLogic(66),false);assert.equal(s.game.updateNativeActors(66),false);assert.equal(s.game.actorDecisionFrame,1);
 s.game.paused=false;s.game.updateNativeLogic(66);s.game.updateNativeActors(66);assert.equal(s.game.actorDecisionFrame,2);assert.equal(ai(s).behavior.clock.currentD8,1);
});
