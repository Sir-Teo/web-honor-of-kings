import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession,SimulationTimeline,replaySimulation,validateReplay,JUNGLE_LAB_OPTIONS,nativeJungleConfiguredStatsPrepared}=await compileSimulation("export{SimulationSession,validateReplay}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';export{JUNGLE_LAB_OPTIONS}from'../tools/interaction/jungle-attack-scenario';export{nativeJungleConfiguredStatsPrepared}from'./native-jungle-configured';");
const config=(jungleKey='266008:1',hero='arthur')=>({scenario:'jungle-attack',hero,seed:42,rank:1,spinTarget:'hero',jungleKey});
const create=(key='266008:1')=>new SimulationSession(config(key));
const receipt=s=>s.report().jungle;
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});

test('all16 configured lab templates keep source stats and use deferred real Game attack paths with portable replay',()=>{
 assert.equal(JUNGLE_LAB_OPTIONS.length,16);
 for(const row of JUNGLE_LAB_OPTIONS){
  const s=create(row.key),stats=nativeJungleConfiguredStatsPrepared(row.key,0,{actualUnmodifiedStaticRowAndDefaultNoOverride:true,actualNormalValuePropertyGetterAndNoPerActorRemap:true,actualDynamicManagerClockMilliseconds:true});
  assert.equal(s.game.units.length,2);assert.equal(s.jungle.source.hp,stats.maxHp);assert.equal(s.jungle.source.attack,stats.attack);assert.equal(s.jungle.source.armor,stats.armor);
  s.command('jungle-attack');assert.equal(receipt(s).attackPending,true);s.advance(1);assert.equal(receipt(s).roots[0].skillId,row.skillId);assert.equal(receipt(s).roots[0].localMs,0);assert.equal(receipt(s).targetHealth,10000);
  s.advance(29);assert.equal(receipt(s).damageRequests,1,row.key);assert.equal(receipt(s).targetHealth,10000-stats.attack,row.key);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true,row.key);
  assert.equal(s.report().nativePhases.logicFrames,s.report().nativePhases.actorFrames);
 }
});

test('range admission and repeated requests preserve Jaguar next-slot cycles without resetting current roots',()=>{
 const s=create();s.command('jungle-target-far');s.command('jungle-attack');s.advance(2);assert.equal(receipt(s).acceptedRoots,0);
 s.command('jungle-target-near');s.command('jungle-repeat');s.advance(1);assert.equal(receipt(s).roots[0].skillId,20630);
 s.advance(23);assert.equal(receipt(s).roots[0].skillId,20631);assert.equal(receipt(s).acceptedRoots,2);
 s.advance(26);assert.equal(receipt(s).roots[0].skillId,20630);assert.equal(receipt(s).acceptedRoots,3);
 s.command('jungle-repeat');s.advance(40);assert.equal(receipt(s).repeat,false);assert.equal(receipt(s).acceptedRoots,3);assert.equal(receipt(s).roots.length,0);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('actual ultimate input interrupts a queued Lizard root, lifts it, and retains ordinary retry gates with one target',()=>{
 const s=create('266023:1');s.command('jungle-hero-ultimate');s.command('jungle-hero-ultimate');assert.equal(s.game.units.length,3);assert.equal(receipt(s).ultimate.accepted,1);assert.equal(receipt(s).ultimate.attempts,2);
 s.advance(5);s.command('jungle-attack');s.advance(2);assert.equal(receipt(s).interruptedRoots,0);s.advance(1);let r=receipt(s);
 assert.equal(r.interruptedRoots,1);assert.equal(r.projectileBirths,0);assert.equal(r.sourceElevationRaw,495);assert.equal(r.sourceControls.length,1);assert.ok(r.sourceControls[0].startsWith('knock:'));
 const cooldown=r.ultimate.cooldownMs,targetHealth=r.ultimate.targetHealth;s.command('jungle-hero-ultimate');r=receipt(s);assert.equal(r.ultimate.accepted,1);assert.equal(r.ultimate.lastAccepted,false);assert.equal(r.ultimate.cooldownMs,cooldown);assert.equal(r.ultimate.targetHealth,targetHealth);assert.equal(s.game.units.length,3);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('a released shot becomes a damage child before the actual ultimate stop and hurts on its next independent pass',()=>{
 const s=create('266023:1');s.command('jungle-hero-ultimate');s.command('jungle-attack');s.advance(6);assert.equal(receipt(s).projectiles.length,1);
 s.advance(2);let r=receipt(s);assert.equal(r.interruptedRoots,1);assert.equal(r.damageChildren.length,1);assert.equal(r.damageRequests,0);assert.equal(r.targetHealth,10000);
 s.advance(1);r=receipt(s);assert.equal(r.damageRequests,1);assert.equal(r.targetHealth,9850);assert.equal(r.latestDamage.sourceId,r.sourceId);assert.equal(r.latestDamage.targetId,r.targetId);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('prepared source death keeps a released projectile alive after removal and retains original credit',()=>{
 const s=create('266023:1');s.command('jungle-attack');s.advance(6);assert.equal(receipt(s).projectileBirths,1);s.command('jungle-source-die');s.advance(20);
 const r=receipt(s);assert.equal(r.sourceDead,true);assert.equal(s.game.units.includes(s.jungle.source),false);assert.equal(r.damageRequests,1);assert.equal(r.latestDamage.sourceId,r.sourceId);assert.equal(r.targetHealth,9850);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('optional jungle AI uses the real bot and prepared aggressor, approaches out of range and stops new movement when released',()=>{
 const s=create();s.command('jungle-target-far');const start={...s.jungle.source.pos};s.command('jungle-ai-toggle');s.advance(30);
 assert.equal(receipt(s).aiEnabled,true);assert.notDeepEqual(s.jungle.source.pos,start);assert.equal(s.jungle.source.nativeJungleAggressorId,s.jungle.target.id);
 s.command('jungle-ai-toggle');const stopped={...s.jungle.source.pos};s.advance(20);assert.deepEqual(s.jungle.source.pos,stopped);assert.equal(receipt(s).aiEnabled,false);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('jungle recipes survive async replay and rewind, while relocation before field birth can prevent interruption',async()=>{
 const s=create('266023:1');s.command('jungle-hero-ultimate');s.advance(5);s.command('jungle-attack');s.advance(3);const recipe=s.toReplay();assert.equal((await replaySimulation(recipe,options())).matched,true);
 const timeline=new SimulationTimeline(s);await timeline.seek(7,options());assert.equal(receipt(timeline.session).interruptedRoots,0);await timeline.seek(8,options());assert.deepEqual(timeline.session.toReplay(),recipe);
 await timeline.seek(6,options());timeline.command('jungle-target-far');await timeline.seek(8,options());assert.equal(receipt(timeline.session).interruptedRoots,0);assert.equal(receipt(timeline.session).sourceHealth,receipt(timeline.session).sourceMaximumHealth);
 await timeline.seek(15,options());assert.equal(receipt(timeline.session).projectileBirths,1);assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
});

test('jungle validation rejects unknown keys and cross-scenario commands without altering older config/report shapes',()=>{
 for(const key of ['unknown','__proto__','constructor','266008:0'])assert.throws(()=>new SimulationSession(config(key)),/Unknown configured jungle/);
 const old=new SimulationSession({...config(),scenario:'world'});assert.equal(Object.hasOwn(old.config,'jungleKey'),false);assert.equal(Object.hasOwn(JSON.parse(old.fingerprint()),'jungle'),false);
 const bad=old.inputReplay();bad.commands=[{frame:0,kind:'jungle-attack'}];assert.throws(()=>validateReplay(bad),/does not belong/);assert.throws(()=>create().command('minion-attack'),/does not belong/);
 for(const hero of ['angela','hou-yi']){const s=new SimulationSession(config('266023:1',hero));assert.match(s.command('jungle-hero-ultimate'),/Choose Arthur/);assert.equal(s.game.units.length,2);assert.equal(Object.hasOwn(receipt(s),'ultimate'),false);}
});
