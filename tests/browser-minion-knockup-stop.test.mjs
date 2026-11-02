import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileSimulation} from '../scripts/simulation.mjs';
const m=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{sourceToSimulation}from'./native-layout';");
const create=(key='166001:1')=>new m.SimulationSession({scenario:'minion-basic',hero:'arthur',seed:42,rank:1,spinTarget:'hero',minionKey:key});
const report=s=>s.report().minions;
const request=s=>{
 const g=s.game,id=g.arthurKnockups.request(g.player.id,s.minions.source.id,true);
 g.arthurKnockupRequests.set(s.minions.source,{actionId:id,unavailableReported:false});g.registerArthurUltimateAction('knockup',id,0);return id;
};

test('Tick6 uses the executed default mask-zero delayed stop, with the same selected minion slot admission',async()=>{
 const knockup=JSON.parse(await readFile('public/reference/native-combat/arthur-knockup.json','utf8'));
 const stop=JSON.parse(await readFile('public/reference/native-combat/arthur-knockup-delayed-stop.json','utf8'));
 const reaction=JSON.parse(await readFile('public/reference/native-minion-behavior/reaction-stop.json','utf8'));
 const track=knockup.program.tracks.find(t=>t.eventClass==='AGE::SetBehaviourModeTick');
 assert.equal(track.events[0].startMs,6);assert.deepEqual(track.conditions,[]);
 assert.equal(track.typeHash,reaction.profiles.cinder.stopTrack.typeHash);
 const fields=t=>Object.fromEntries(t.events[0].properties.map(p=>[p.name,p.value]));
 assert.deepEqual(fields(track),fields(reaction.profiles.cinder.stopTrack));
 assert.equal(stop.constructorFixture.delayedMask,0);assert.equal(stop.constructorFixture.stopMove,true);
 assert.ok(stop.fixtures.some(f=>f.family==='controller'&&f.activeSlot===0&&!f.delayBefore&&f.stopRequests.length===1));
 assert.ok(reaction.minionRootForbidTracks.every(p=>!fields(p.track).delaySkillAbort));
});

test('control entry at6ms leaves the minion root alive; crossing6 delivers one stop',()=>{
 const s=create();s.command('minion-attack');s.advance(1);const root=s.game.minionRoots.get(s.minions.source);request(s);
 s.game.advanceArthurUltimateHurts(0);assert.equal(s.minions.attackReadiness(),'active attack');
 s.game.advanceArthurUltimateHurts(6);assert.equal(s.minions.attackReadiness(),'restricted');assert.equal(root.action.ended,false);assert.equal(report(s).attacks.cancelledRoots,0);
 s.game.advanceArthurUltimateHurts(1);assert.equal(root.action.ended,true);assert.equal(report(s).attacks.cancelledRoots,1);
 s.game.advanceArthurUltimateHurts(493);assert.equal(report(s).attacks.cancelledRoots,1);assert.equal(s.minions.attackReadiness(),'restricted');
 s.game.advanceArthurUltimateHurts(1);assert.equal(s.minions.attackReadiness(),'ready');
});

test('the admitted delayed stop terminates all31 accepted minion roots before their later release ticks',()=>{
 for(const key of Object.keys(m.NATIVE_MINION_ATTACK_SLOTS)){
  const s=create(key);s.command('minion-attack');s.advance(1);const root=s.game.minionRoots.get(s.minions.source);request(s);
  s.advance(1);assert.equal(root.action.ended,true,key);assert.equal(report(s).attacks.cancelledRoots,1,key);assert.equal(report(s).attacks.releases,0,key);
  s.advance(8);assert.equal(report(s).attacks.cancelledRoots,1,key);assert.equal(report(s).attacks.releases,0,key);
 }
});

test('superseded pending knockups do not stop early and old cleanup leaves the replacement contribution intact',()=>{
 const s=create();s.command('minion-attack');s.advance(1);const old=request(s),next=request(s);assert.notEqual(next,old);
 s.game.advanceArthurUltimateHurts(6);assert.equal(report(s).attacks.cancelledRoots,0);assert.deepEqual([...s.game.arthurUltimateControls.get(s.minions.source.id)],['knock:'+next]);
 s.game.advanceArthurUltimateHurts(1);assert.equal(report(s).attacks.cancelledRoots,1);assert.deepEqual(s.game.arthurKnockups.actionIds(),[next]);
});

test('an immune target retains its root and a released child retains its victim and replacement after a stop',()=>{
 const immune=create();immune.command('minion-attack');immune.advance(1);immune.minions.source.immune=10;request(immune);immune.advance(1);
 assert.equal(report(immune).attacks.cancelledRoots,0);assert.equal(immune.game.minionRoots.has(immune.minions.source),true);assert.equal(immune.game.arthurUltimateControls.has(immune.minions.source.id),false);
 for(const frame of [8,20]){
  const s=create('1660012:1');s.command('minion-attack');s.advance(8);s.command('minion-target-far');s.advance(frame-8);
  const replacement=s.game.minionReplacements.get(s.minions.source)?.skillId;request(s);s.advance(1);
  assert.equal(report(s).attacks.cancelledRoots,1);assert.equal(report(s).attacks.projectiles,1);s.advance(41);
  assert.equal(report(s).attacks.releases,1);assert.equal(report(s).attacks.appliedHurts,1);assert.equal(s.game.minionReplacements.get(s.minions.source)?.skillId,replacement);
 }
});

test('an actual ultimate field delivers its knockup stop before the following minion damage callback',()=>{
 const s=create(),g=s.game;
 const enemy=g.createUnit('hero','red',m.sourceToSimulation({x:-17,z:-20}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
 g.player.skillRanks[2]=1;g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:enemy.pos,attack:false});assert.equal(g.castSkill(2),true);
 s.advance(5);s.command('minion-attack');s.advance(2);assert.equal(report(s).attacks.cancelledRoots,0);
 const original=g.applyArthurUltimateHurts.bind(g),beforeDamage=[];
 g.applyArthurUltimateHurts=events=>{
  if(events.some(e=>e.targetId===s.minions.source.id&&e.kind==='behavior-request'))beforeDamage.push({cancelled:report(s).attacks.cancelledRoots,sourceHP:report(s).sourceHealth,hasRoot:g.minionRoots.has(s.minions.source)});
  original(events);
 };
 s.advance(1);assert.deepEqual(beforeDamage,[{cancelled:1,sourceHP:1870,hasRoot:false}]);assert.equal(report(s).sourceHealth,1793);assert.equal(report(s).attacks.cancelledRoots,1);assert.equal(report(s).attacks.releases,0);
});
