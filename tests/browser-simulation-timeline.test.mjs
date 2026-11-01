import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession,SimulationTimeline,SIMULATION_FRAME_LIMIT}=await compileSimulation(
  "export{SimulationSession,SIMULATION_FRAME_LIMIT}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const config=(scenario='arthur-basic',hero='arthur')=>({scenario,hero,seed:42,rank:1,spinTarget:'minion'});
function options(extra={}){let time=0;return{signal:new AbortController().signal,now:()=>time+=10,yieldControl:async()=>{},...extra};}

test('rewind inspects the charged-hit lead-up and resumes the same recorded future exactly',async()=>{
  const s=new SimulationSession(config());s.command('cast-charge');s.advance(1);s.command('attack-once');s.advance(9);
  const recipe=s.toReplay(),timeline=new SimulationTimeline(s),random=Math.random;
  assert.equal(await timeline.seek(3,options()),'reached');
  assert.equal(timeline.session.frames,3);assert.equal(timeline.recordedThrough,10);
  assert.equal(timeline.session.report().basic.targetHealth,1675);
  assert.equal(timeline.session.report().basic.targetControl.remainingActionMs,434);
  assert.equal(s.frames,10);assert.deepEqual(s.toReplay(),recipe);
  assert.equal(await timeline.seek(0,options()),'reached');
  assert.deepEqual(timeline.session.inputReplay().commands,[{frame:0,kind:'cast-charge'}]);
  assert.equal(await timeline.seek(10,options()),'reached');
  assert.deepEqual(timeline.session.toReplay(),recipe);assert.equal(Math.random,random);
});

test('endpoint command groups are included on rewind and not repeated by a same-frame seek or forward step',async()=>{
  const s=new SimulationSession(config('arthur-s2'));s.command('cast-spin');s.advance(4);
  s.command('move-spin-caster');s.command('move-spin-caster');s.command('move-spin-caster');s.advance(6);
  const expected=s.toReplay(),timeline=new SimulationTimeline(s);
  await timeline.seek(4,options());assert.equal(timeline.session.commandCount,4);assert.equal(timeline.session.report().spin.moved,true);
  const atFour=timeline.session.fingerprint();await timeline.seek(4,options());assert.equal(timeline.session.fingerprint(),atFour);
  await timeline.seek(5,options());assert.equal(timeline.session.commandCount,4);
  await timeline.seek(10,options());assert.deepEqual(timeline.session.toReplay(),expected);
});

test('cancelled forward command groups resume the undelivered suffix and export complete paired frames',async()=>{
  const s=new SimulationSession(config('fountain'));s.command('leave-fountain');s.advance(3);
  s.command('enter-fountain');s.command('leave-fountain');s.command('enter-fountain');s.advance(2);s.command('drain-resources');s.advance(3);
  const expected=s.toReplay(),timeline=new SimulationTimeline(s);await timeline.seek(2,options());
  const current=timeline.session,controller=new AbortController();let yields=0;
  const status=await timeline.seek(8,options({signal:controller.signal,yieldControl:async()=>{if(++yields===2)controller.abort();}}));
  assert.equal(status,'cancelled');assert.equal(timeline.session,current);assert.equal(current.frames,3);assert.equal(current.commandCount,2);
  assert.equal(current.report().nativePhases.pendingActorMs,null);assert.equal(SimulationSession.fromReplay(current.toReplay()).matched,true);
  assert.equal(timeline.recordedThrough,8);await timeline.seek(8,options());assert.deepEqual(timeline.session.toReplay(),expected);
});

test('cancelled private rewind preserves the displayed state and the retained future',async()=>{
  const s=new SimulationSession(config('fountain'));s.command('leave-fountain');s.advance(60);s.command('enter-fountain');s.advance(40);
  const timeline=new SimulationTimeline(s);await timeline.seek(80,options());
  const displayed=timeline.session,before=displayed.toReplay(),controller=new AbortController();
  const status=await timeline.seek(70,options({signal:controller.signal,yieldControl:async()=>controller.abort()}));
  assert.equal(status,'cancelled');assert.equal(timeline.session,displayed);assert.deepEqual(displayed.toReplay(),before);assert.equal(timeline.recordedThrough,100);
  await timeline.seek(100,options());assert.deepEqual(timeline.session.toReplay(),s.toReplay());
});

test('a new command branches at the inspected frame; invalid commands preserve the recorded future',async()=>{
  const s=new SimulationSession(config('fountain'));s.advance(5);s.command('leave-fountain');s.advance(5);s.command('enter-fountain');s.advance(10);
  const timeline=new SimulationTimeline(s);await timeline.seek(3,options());
  assert.throws(()=>timeline.command('cast-spin'),/does not belong/);assert.equal(timeline.recordedThrough,20);
  timeline.command('drain-resources');assert.equal(timeline.recordedThrough,3);
  await timeline.seek(20,options());const branch=timeline.session.toReplay();
  assert.deepEqual(branch.commands,[{frame:3,kind:'drain-resources'}]);assert.equal(SimulationSession.fromReplay(branch).matched,true);
  assert.notEqual(branch.expectedFingerprint,s.fingerprint());
  await timeline.seek(2,options());await timeline.seek(20,options());assert.deepEqual(timeline.session.toReplay(),branch);
});

test('world seeks preserve the seeded stream across waves and resume beyond recorded time without rebuilding forward',async()=>{
  const s=new SimulationSession(config('world','hou-yi'));s.advance(350);
  const timeline=new SimulationTimeline(s);await timeline.seek(80,options());const rewound=timeline.session,random=Math.random;
  await timeline.seek(350,options({onProgress:()=>assert.equal(Math.random,random)}));
  assert.equal(timeline.session,rewound);assert.equal(rewound.fingerprint(),s.fingerprint());
  await timeline.seek(400,options());s.advance(50);assert.equal(timeline.session,rewound);assert.equal(rewound.fingerprint(),s.fingerprint());
  assert.ok(rewound.report().actors>10);assert.equal(rewound.report().nativePhases.pendingActorMs,null);
});

test('invalid targets and already cancelled seeks leave the current session untouched',async()=>{
  const s=new SimulationSession(config());s.advance(10);const timeline=new SimulationTimeline(s),before=s.fingerprint();
  for(const target of [-1,.5,NaN,Infinity,SIMULATION_FRAME_LIMIT+1])await assert.rejects(timeline.seek(target,options()),/Target frame/);
  const controller=new AbortController();controller.abort();
  assert.equal(await timeline.seek(5,options({signal:controller.signal})),'cancelled');assert.equal(timeline.session,s);assert.equal(s.fingerprint(),before);
  assert.equal(timeline.recordedThrough,10);
});
