import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession,SimulationTimeline,replaySimulation,validateReplay}=await compileSimulation(
  "export{SimulationSession,validateReplay}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';");
const config=(hero='angela')=>({scenario:'recall-recovery',hero,seed:42,rank:1,spinTarget:'hero'});
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});

test('all three spell-lab heroes retain Recall at6996ms and return once on paired frame107',()=>{
  for(const hero of ['angela','arthur','hou-yi']){
    const s=new SimulationSession(config(hero)),start=s.report().spells.position;
    s.command('recall');s.advance(106);let r=s.report().spells;
    assert.equal(r.recall.actionMs,6996);assert.equal(r.recall.active,true);assert.equal(r.recall.remainingMs,4);
    assert.equal(r.hudDuration,7);assert.equal(r.hudRemaining,.004);assert.deepEqual(r.position,start);
    s.advance(1);r=s.report().spells;assert.equal(r.recall.returned,1);assert.equal(r.recall.active,false);assert.deepEqual(r.position,r.spawn);
    assert.equal(r.hudRemaining,0);s.advance(5);assert.equal(s.report().spells.recall.returned,1);
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  }
});

test('Recovery keeps its first-positive root, deferred child and NoEnergy exclusion in the shared lab',()=>{
  for(const hero of ['angela','arthur','hou-yi']){
    const s=new SimulationSession(config(hero));s.command('recover');assert.equal(s.report().spells.recovery.cooldownMs,0);
    s.advance(1);let r=s.report().spells;assert.equal(r.health,1000);assert.equal(r.recovery.effectMs,0);assert.equal(r.recovery.cooldownMs,59934);
    s.advance(1);r=s.report().spells;assert.equal(r.health,1106);assert.equal(r.recovery.healthRequests,1);assert.equal(r.recovery.manaRequests,hero==='arthur'?0:1);
    s.advance(76);r=s.report().spells;assert.equal(r.recovery.healthRequests,5);assert.equal(r.recovery.manaRequests,hero==='arthur'?0:5);assert.equal(r.health,1530);
    assert.equal(r.recovery.effectMs,null);assert.ok(r.recovery.cooldownMs>0);
  }
});

test('shielded hero damage cancels both spells before HP loss while jungle damage preserves Recovery',()=>{
  for(const command of ['recall-hero-hit','recall-monster-hit']){
    const s=new SimulationSession(config());s.command('recover');s.command('recall');s.advance(2);
    const hp=s.report().spells.health;s.command(command);let r=s.report().spells;
    assert.equal(r.health,hp);assert.equal(r.shield,0);assert.equal(r.recall.active,false);assert.equal(r.recall.cancelled,1);
    assert.equal(r.recovery.damageInterrupts,command==='recall-hero-hit'?1:0);
    assert.equal(r.recovery.effectMs===null,command==='recall-hero-hit');
    s.advance(18);r=s.report().spells;assert.equal(r.recall.returned,0);assert.equal(r.recovery.healthRequests,command==='recall-hero-hit'?1:2);
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  }
});

test('friendly prepared damage is rejected and repeated Recall input cancels without stopping Recovery',()=>{
  const s=new SimulationSession(config());s.command('recover');s.command('recall');s.advance(2);
  const before=s.report().spells;s.command('recall-ally-hit');let r=s.report().spells;
  assert.equal(r.health,before.health);assert.equal(r.shield,100);assert.deepEqual(r.recall,before.recall);assert.deepEqual(r.recovery,before.recovery);
  s.command('recall');r=s.report().spells;assert.equal(r.recall.cancelled,1);assert.equal(r.recall.active,false);assert.notEqual(r.recovery.effectMs,null);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('queued movement exports at an endpoint and cancels in the next real Actor pass',()=>{
  const s=new SimulationSession(config());s.command('recall');s.advance(105);s.command('recall-move');
  assert.equal(s.report().spells.movePending,true);const replayed=SimulationSession.fromReplay(s.toReplay());assert.equal(replayed.matched,true);
  const before=s.report().spells.position;s.advance(1);replayed.session.advance(1);const r=s.report().spells;
  assert.equal(r.movePending,false);assert.equal(r.recall.active,false);assert.equal(r.recall.returned,0);assert.notDeepEqual(r.position,before);
  assert.equal(s.fingerprint(),replayed.session.fingerprint());s.advance(5);assert.equal(s.report().spells.recall.returned,0);
  // At frame106 the next Action pass returns before that frame's Actor input.
  const late=new SimulationSession(config());late.command('recall');late.advance(106);late.command('recall-move');late.advance(1);
  assert.equal(late.report().spells.recall.returned,1);assert.equal(late.report().spells.recall.cancelled,0);
});

test('spell input history survives async replay and backward inspection, then branches on a different damage source',async()=>{
  const s=new SimulationSession(config());s.command('recover');s.command('recall');s.advance(2);s.command('recall-monster-hit');s.advance(18);
  const recipe=s.toReplay(),asyncReplay=await replaySimulation(recipe,options());assert.equal(asyncReplay.matched,true);
  const timeline=new SimulationTimeline(s);await timeline.seek(1,options());assert.equal(timeline.session.report().spells.recall.actionMs,66);
  await timeline.seek(20,options());assert.deepEqual(timeline.session.toReplay(),recipe);
  await timeline.seek(1,options());timeline.command('recall-hero-hit');await timeline.seek(20,options());
  assert.equal(timeline.session.report().spells.recovery.healthRequests,0);assert.equal(timeline.session.report().spells.recovery.damageInterrupts,1);
  assert.deepEqual(timeline.session.inputReplay().commands,[{frame:0,kind:'recover'},{frame:0,kind:'recall'},{frame:1,kind:'recall-hero-hit'}]);
  assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
});

test('new commands stay scenario-scoped and older scenario fingerprint shapes stay unchanged',()=>{
  const s=new SimulationSession(config());assert.throws(()=>s.command('attack-once'),/does not belong/);
  const invalid=s.inputReplay();invalid.commands=[{frame:0,kind:'cast-spin'}];assert.throws(()=>validateReplay(invalid),/does not belong/);
  const old=new SimulationSession({...config(),scenario:'world'});assert.equal(Object.hasOwn(JSON.parse(old.fingerprint()),'spells'),false);
  const foreign=old.inputReplay();foreign.commands=[{frame:0,kind:'recall'}];assert.throws(()=>validateReplay(foreign),/does not belong/);
});
