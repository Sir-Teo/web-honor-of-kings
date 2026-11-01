import test from'node:test';
import assert from'node:assert/strict';
import{compileSimulation}from'../scripts/simulation.mjs';
const{SimulationSession,validateReplay,SimulationTimeline,replaySimulation,NATIVE_MINION_ATTACK_SLOTS,nativeMinionStats,configuredMinionAttack}=await compileSimulation(
 "export{SimulationSession,validateReplay}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{nativeMinionStats}from'./native-minion-stats';export{configuredMinionAttack}from'./browser-minion-attack';");
const config=(minionKey='166000:1',hero='arthur')=>({scenario:'minion-basic',hero,seed:42,rank:1,spinTarget:'hero',minionKey});
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});
const receipt=s=>s.report().minions;

test('all31 minion lab sources keep source combat stats and deliver a single deferred attack through paired Game phases',()=>{
 for(const key of Object.keys(NATIVE_MINION_ATTACK_SLOTS)){
  const s=new SimulationSession(config(key)),stats=nativeMinionStats(key,0);assert.equal(s.game.units.length,2);
  assert.equal(s.minions.source.attack,stats.attack);assert.equal(s.minions.source.hp,stats.maxHp);assert.equal(receipt(s).targetHealth,10000);
  s.command('minion-attack');assert.equal(receipt(s).attackPending,true);s.advance(1);
  assert.equal(receipt(s).targetHealth,10000);assert.equal(receipt(s).attacks.roots[0].rootMs,0);assert.equal(receipt(s).attackPending,false);
  s.advance(40);assert.equal(receipt(s).attacks.appliedHurts,1);assert.equal(receipt(s).targetHealth,10000-stats.attack);
  assert.equal(s.report().nativePhases.logicFrames,s.report().nativePhases.actorFrames);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 }
});
test('all three prepared hero receivers stay stationary and respect search admission before accepting a source request',()=>{
 for(const hero of ['arthur','angela','hou-yi']){
  const s=new SimulationSession(config('166001:1',hero));s.command('minion-target-far');s.command('minion-attack');s.advance(5);
  assert.equal(receipt(s).attacks.accepted,0);assert.equal(receipt(s).attackPending,false);assert.equal(receipt(s).targetHealth,10000);
  s.command('minion-target-near');const pos={...s.minions.target.pos};s.command('minion-attack');s.advance(30);
  assert.equal(receipt(s).attacks.accepted,1);assert.equal(receipt(s).attacks.appliedHurts,1);assert.deepEqual(s.minions.target.pos,pos);
 }
});
test('repeated requests preserve wizard cycle, changing range and recovery instead of resetting active roots',()=>{
 const s=new SimulationSession(config('1660012:1'));assert.equal(receipt(s).searchRangeRaw,6000);s.command('minion-auto-attack');s.advance(1);
 for(const id of [100121,10022,10023,10012]){assert.equal(receipt(s).attacks.roots[0].skillId,id);s.advance(20);}
 assert.equal(receipt(s).searchRangeRaw,7000);s.command('minion-auto-attack');s.advance(100);
 assert.equal(receipt(s).autoAttack,false);assert.equal(receipt(s).selectedSkillId,10012);assert.equal(receipt(s).replacement.remainingMs,null);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('source death before release cancels; death after release lets the accepted projectile finish after corpse removal',()=>{
 const early=new SimulationSession(config('166001:1'));early.command('minion-attack');early.advance(2);early.command('minion-source-die');early.advance(40);
 assert.equal(receipt(early).attacks.releases,0);assert.equal(receipt(early).attacks.cancelledRoots,1);assert.equal(receipt(early).targetHealth,10000);
 const late=new SimulationSession(config('166001:1'));late.command('minion-attack');late.advance(8);assert.equal(receipt(late).attacks.releases,1);
 late.command('minion-source-die');late.advance(40);assert.equal(receipt(late).attacks.appliedHurts,1);assert.equal(late.game.units.includes(late.minions.source),false);
 assert.equal(SimulationSession.fromReplay(late.toReplay()).matched,true);
});
test('moving or killing a released projectile victim exercises the stable accepted ID without inventing a replacement',()=>{
 const moving=new SimulationSession(config('166001:1'));moving.command('minion-attack');moving.advance(8);moving.command('minion-target-far');moving.advance(70);
 assert.equal(receipt(moving).attacks.impacts,1);assert.equal(receipt(moving).attacks.appliedHurts,1);
 const dead=new SimulationSession(config('166001:1'));dead.command('minion-attack');dead.advance(8);dead.command('minion-target-die');dead.advance(30);
 assert.equal(receipt(dead).attacks.impacts,0);assert.equal(receipt(dead).attacks.appliedHurts,0);assert.equal(receipt(dead).targetDead,true);
 assert.equal(SimulationSession.fromReplay(dead.toReplay()).matched,true);
});
test('queued requests, selected unit, recovery timer and deaths survive replay, rewind and branching',async()=>{
 const s=new SimulationSession(config('1660012:1'));s.command('minion-auto-attack');s.advance(20);s.command('minion-target-far');s.advance(80);
 const recipe=s.toReplay();assert.equal((await replaySimulation(recipe,options())).matched,true);
 const timeline=new SimulationTimeline(s);await timeline.seek(0,options());assert.equal(receipt(timeline.session).autoAttack,true);
 await timeline.seek(100,options());assert.deepEqual(timeline.session.toReplay(),recipe);
 await timeline.seek(20,options());timeline.command('minion-source-die');await timeline.seek(100,options());assert.equal(receipt(timeline.session).sourceDead,true);
 assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
 const pending=new SimulationSession(config());pending.command('minion-attack');const restored=SimulationSession.fromReplay(pending.toReplay());assert.equal(restored.matched,true);
 pending.advance(30);restored.session.advance(30);assert.equal(restored.session.fingerprint(),pending.fingerprint());
});
test('minion setup rejects unknown and prototype keys, scopes commands and preserves prior replay config shapes',()=>{
 for(const key of ['no-such-unit','__proto__','constructor','toString']){assert.equal(configuredMinionAttack(key),undefined);assert.throws(()=>new SimulationSession(config(key)),/Unknown lane-minion/);}
 const old=new SimulationSession({...config(),scenario:'world'});assert.equal(Object.hasOwn(old.config,'minionKey'),false);assert.equal(Object.hasOwn(JSON.parse(old.fingerprint()),'minions'),false);
 const bad=old.inputReplay();bad.commands=[{frame:0,kind:'minion-attack'}];assert.throws(()=>validateReplay(bad),/does not belong/);
 assert.throws(()=>new SimulationSession(config()).command('siege-attack'),/does not belong/);
});
