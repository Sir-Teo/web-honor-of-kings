import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileSimulation} from '../scripts/simulation.mjs';
const m=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{sourceToSimulation}from'./native-layout';");
const create=(key='166001:1')=>new m.SimulationSession({scenario:'minion-basic',hero:'arthur',seed:42,rank:1,spinTarget:'hero',minionKey:key});
const report=s=>s.report().minions;
const request=(s,combineId)=>s.game.registerArthurUltimateAction('hurt',s.game.arthurUltimateHurts.request(combineId,s.game.player.id,s.minions.source.id,0),0);

test('ultimate minion hurt programs select the already executed clearMove/immediate-stop template before damage and Forbid',async()=>{
 const hurt=JSON.parse(await readFile('public/reference/native-combat/arthur-ultimate-hurts.json','utf8'));
 const reaction=JSON.parse(await readFile('public/reference/native-minion-behavior/reaction-stop.json','utf8'));
 const fields=t=>Object.fromEntries(t.events[0].properties.map(p=>[p.name,p.value]));
 const reference=reaction.profiles.ordinary;
 for(const program of hurt.programs){
  const stop=program.tracks.find(t=>t.eventClass==='AGE::SetBehaviourModeTick'),damage=program.tracks.find(t=>t.eventClass==='AGE::SkillFuncInstant'),forbid=program.tracks.find(t=>t.eventClass==='AGE::ForbidAbilityDuration');
  assert.equal(stop.typeHash,reference.stopTrack.typeHash);assert.deepEqual(fields(stop),fields(reference.stopTrack));
  assert.ok(stop.index<damage.index&&damage.index<forbid.index);assert.equal(stop.events[0].startMs,0);
  assert.equal(forbid.typeHash,reference.forbidTrack.typeHash);
  const {attackerId,...permissions}=fields(forbid);assert.equal(attackerId,1);
  const {attackerId:ignored,...expected}=fields(reference.forbidTrack);assert.deepEqual(permissions,expected);
 }
 assert.equal(hurt.categoryFixtures.filter(f=>f.category==='ordinary-minion'&&f.result).length,2);
});

test('both accepted ultimate hurt effects stop all31 ordinary minion roots on positive entry, once',()=>{
 for(const key of Object.keys(m.NATIVE_MINION_ATTACK_SLOTS))for(const combine of [166300,166310]){
  const s=create(key);s.command('minion-attack');s.advance(1);const root=s.game.minionRoots.get(s.minions.source);assert.ok(root,key);
  request(s,combine);s.game.advanceArthurUltimateHurts(0);assert.equal(report(s).attacks.cancelledRoots,0,key);
  s.advance(1);assert.equal(root.action.ended,true,key);assert.equal(report(s).attacks.cancelledRoots,1,key);assert.equal(s.minions.attackReadiness(),'restricted',key);
  s.advance(5);assert.equal(report(s).attacks.cancelledRoots,1,key);assert.equal(report(s).attacks.releases,0,key);
 }
});

test('the1000ms hurt contribution lets normal AI clocks run while rejecting attacks until its own release',()=>{
 const s=create();s.command('minion-target-near');s.command('minion-ai-toggle');s.advance(7);request(s,166310);s.advance(1);
 assert.equal(report(s).attacks.cancelledRoots,1);const clock=report(s).ai.behavior.clock.currentD8;
 s.advance(14);assert.equal(report(s).attacks.accepted,1);assert.equal(s.minions.attackReadiness(),'restricted');assert.ok(report(s).ai.behavior.clock.currentD8>clock);
 s.advance(1);assert.equal(report(s).attacks.accepted,2);assert.equal(report(s).ai.agent.treeStepped,true);
});

test('stopping a late ultimate victim preserves its released shot and independently installed replacement',()=>{
 for(const frame of [8,20]){
  const s=create('1660012:1');s.command('minion-attack');s.advance(8);s.command('minion-target-far');s.advance(frame-8);
  const replacement=s.game.minionReplacements.get(s.minions.source)?.skillId;request(s,166310);s.advance(1);
  assert.equal(report(s).attacks.cancelledRoots,1);assert.equal(report(s).attacks.projectiles,1);s.advance(41);
  assert.equal(report(s).attacks.releases,1);assert.equal(report(s).attacks.appliedHurts,1);assert.equal(s.game.minionReplacements.get(s.minions.source)?.skillId,replacement);
 }
});

test('immunity retains an accepted root, while lethal admitted hurt stops it before death cleanup',()=>{
 for(const immune of [false,true]){
  const s=create();s.command('minion-attack');s.advance(1);s.minions.source.immune=immune?10:0;if(!immune)s.minions.source.hp=1;
  request(s,166310);s.advance(1);assert.equal(report(s).attacks.cancelledRoots,immune?0:1);assert.equal(s.minions.source.dead,!immune);
  assert.equal(s.game.minionRoots.has(s.minions.source),immune);assert.equal(s.game.arthurUltimateControls.has(s.minions.source.id),false);
 }
});

test('an actual Arthur ultimate field stops an unreleased nearby minion attack and keeps hurt/knockup ownership separate',()=>{
 const s=create(),g=s.game;
 const enemy=g.createUnit('hero','red',m.sourceToSimulation({x:-17,z:-20}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
 g.player.skillRanks[2]=1;g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:enemy.pos,attack:false});assert.equal(g.castSkill(2),true);
 s.advance(5);s.command('minion-attack');s.advance(2);assert.equal(report(s).attacks.accepted,1);assert.equal(report(s).attacks.cancelledRoots,0);
 s.advance(1);assert.equal(report(s).attacks.cancelledRoots,1);assert.equal(report(s).attacks.releases,0);assert.equal(report(s).sourceHealth,1793);
 const controls=g.arthurUltimateControls.get(s.minions.source.id);assert.ok([...controls].some(t=>t.startsWith('hurt:')));assert.ok([...controls].some(t=>t.startsWith('knock:')));
 s.advance(7);assert.ok([...g.arthurUltimateControls.get(s.minions.source.id)].every(t=>t.startsWith('hurt:')));assert.equal(s.minions.attackReadiness(),'restricted');
});
