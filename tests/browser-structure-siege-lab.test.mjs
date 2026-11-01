import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const{SimulationSession,validateReplay,SimulationTimeline,replaySimulation}=await compileSimulation(
 "export{SimulationSession,validateReplay}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';");
const config=(scenario='crystal-siege',hero='arthur')=>({scenario,hero,seed:42,rank:1,spinTarget:'hero'});
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});
const hit=s=>{const hp=s.report().siege.targetHealth;s.command('siege-attack');s.advance(30);return hp-s.report().siege.targetHealth;};

test('all six siege setups use actual player attack delivery and source structure defense',()=>{
 for(const scenario of ['tower-siege','crystal-siege'])for(const hero of ['arthur','angela','hou-yi']){
  const s=new SimulationSession(config(scenario,hero)),r=s.report().siege;assert.equal(s.config.hero,hero);
  assert.equal(s.game.units.length,2);assert.equal(r.damageRequests,0);assert.equal(r.controller.counter,0);
  assert.equal(hit(s),scenario==='tower-siege'?33:4);const after=s.report().siege;
  assert.equal(after.latestDamage.before,75);assert.equal(after.latestDamage.originatingSlot,0);assert.equal(after.damageRequests,1);
  assert.equal(s.report().nativePhases.logicFrames,s.report().nativePhases.actorFrames);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 }
});
test('prepared lane entry, exit and death require real scans and fresh IDs after death',()=>{
 for(const scenario of ['tower-siege','crystal-siege']){
  const s=new SimulationSession(config(scenario));s.command('siege-minion-enter');let r=s.report().siege;
  assert.equal(r.controller.counter,0);assert.equal(r.damageRequests,0);const id=r.minion.id;s.advance(5);assert.equal(s.report().siege.controller.counter,1);
  assert.equal(hit(s),scenario==='tower-siege'?75:37);
  s.command('siege-minion-leave');assert.equal(s.report().siege.controller.counter,1);s.advance(5);assert.equal(s.report().siege.controller.counter,0);
  s.command('siege-minion-enter');s.advance(5);s.command('siege-minion-die');assert.equal(s.report().siege.controller.counter,1);
  s.advance(5);assert.equal(s.report().siege.controller.counter,0);s.command('siege-minion-enter');assert.ok(s.report().siege.minion.id>id);
  s.advance(5);assert.equal(s.report().siege.controller.counter,1);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 }
});
test('four-minute controls use the actual integer clock; a queued pre-boundary attack lands afterward',()=>{
 const s=new SimulationSession(config());s.command('siege-minion-enter');s.advance(3636);let r=s.report().siege;
 assert.equal(r.logicalTimeMs,239976);assert.deepEqual(r.basicProtection,{block15c:0,reduction18c:5000});s.command('siege-attack');
 s.advance(1);r=s.report().siege;assert.equal(r.logicalTimeMs,240042);assert.deepEqual(r.basicProtection,{block15c:0,reduction18c:0});
 s.advance(29);r=s.report().siege;assert.equal(r.targetMaximumHealth-r.targetHealth,75);assert.equal(r.latestDamage.reduction,0);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('held attacks build Hou Yi passive and deliver strengthened packets through the same siege receiver',()=>{
 const s=new SimulationSession(config('crystal-siege','hou-yi'));s.command('siege-auto-attack');s.advance(120);
 const r=s.report().siege;assert.equal(r.autoAttack,true);assert.ok(r.damageRequests>4);assert.equal(r.latestDamage.originatingSlot,0);assert.equal(r.latestDamage.block,30);
 s.command('siege-auto-attack');const replay=SimulationSession.fromReplay(s.toReplay());assert.equal(replay.matched,true);
 assert.equal(replay.session.report().siege.autoAttack,false);
});
test('endpoint input, replay, backward inspection and branching preserve siege counters and pending intent',async()=>{
 const s=new SimulationSession(config());s.command('siege-attack');assert.equal(s.report().siege.attackPending,true);
 const endpoint=SimulationSession.fromReplay(s.toReplay());assert.equal(endpoint.matched,true);s.advance(30);endpoint.session.advance(30);assert.equal(endpoint.session.fingerprint(),s.fingerprint());
 s.command('siege-minion-enter');s.advance(10);const recipe=s.toReplay();assert.equal((await replaySimulation(recipe,options())).matched,true);
 const timeline=new SimulationTimeline(s);await timeline.seek(0,options());assert.equal(timeline.session.report().siege.attackPending,true);
 await timeline.seek(40,options());assert.deepEqual(timeline.session.toReplay(),recipe);
 await timeline.seek(30,options());timeline.command('siege-minion-leave');await timeline.seek(40,options());
 assert.equal(timeline.session.report().siege.controller.counter,0);assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
});
test('ordinary held attacks can finish the exposed crystal and replay the terminal frame exactly',()=>{
 const s=new SimulationSession(config());s.command('siege-minion-enter');s.command('siege-auto-attack');s.advance(10000);
 assert.equal(s.game.matchResult,'blue');assert.ok(s.frames<10000);assert.equal(s.report().siege.targetHealth,0);assert.equal(s.report().siege.controller,null);
 const frames=s.frames;s.advance(5);assert.equal(s.frames,frames);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('siege commands stay scenario-scoped and prior version1 fingerprint shapes stay unchanged',()=>{
 const s=new SimulationSession(config());assert.throws(()=>s.command('attack-once'),/does not belong/);
 const old=new SimulationSession({...config(),scenario:'world'});assert.equal(Object.hasOwn(JSON.parse(old.fingerprint()),'siege'),false);
 const bad=old.inputReplay();bad.commands=[{frame:0,kind:'siege-attack'}];assert.throws(()=>validateReplay(bad),/does not belong/);
});
