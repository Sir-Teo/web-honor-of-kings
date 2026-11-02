import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession,SimulationTimeline,replaySimulation,nativeMinionStats}=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';export{nativeMinionStats}from'./native-minion-stats';");
const config=(hero='arthur')=>({scenario:'minion-basic',hero,seed:42,rank:1,spinTarget:'hero',minionKey:'166001:1'});
const create=()=>new SimulationSession(config());
const receipt=s=>s.report().minions;
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});

test('ultimate setup learns rank1 and adds one real enemy hero while preserving the minion combat profile',()=>{
 const s=create(),before=nativeMinionStats('166001:1',0);assert.equal(Object.hasOwn(receipt(s),'heroUltimate'),false);
 assert.match(s.command('minion-hero-ultimate'),/accepted/);const r=receipt(s),u=r.heroUltimate;
 assert.equal(s.game.units.length,3);assert.equal(s.game.player.skillRanks[2],1);assert.equal(s.minions.source.hp,before.maxHp);assert.equal(s.minions.source.attack,before.attack);
 assert.equal(u.attempts,1);assert.equal(u.accepted,1);assert.equal(u.lastAccepted,true);assert.equal(u.targetHealth,10000);assert.equal(u.cooldownMs,0);assert.equal(u.playerRootMs,0);
 const target=s.game.units.find(t=>t.id===u.targetId),raw=s.game.movementRawPosition(s.minions.source.pos);assert.equal(target.team,'red');assert.equal(target.heroId,'angela');assert.deepEqual(u.targetPositionRaw,{x:raw.x+3000,y:0,z:raw.z});
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('the portable ultimate command runs real dash, deferred field, minion stop, Q32 flight and separate restriction leave',()=>{
 const s=create();s.command('minion-hero-ultimate');s.advance(5);assert.equal(receipt(s).heroUltimate.playerRootMs,330);assert.equal(receipt(s).heroUltimate.pendingFields,0);
 s.command('minion-attack');s.advance(2);assert.equal(receipt(s).attacks.accepted,1);assert.equal(receipt(s).attacks.cancelledRoots,0);assert.equal(receipt(s).heroUltimate.pendingFields,1);
 s.advance(1);let r=receipt(s);assert.equal(r.attacks.cancelledRoots,1);assert.equal(r.attacks.releases,0);assert.equal(r.sourceHealth,1793);assert.equal(r.heroUltimate.sourceElevationRaw,495);assert.equal(r.heroUltimate.sourceControls.length,2);assert.equal(r.heroUltimate.cooldownMs,41472);
 const heights=[495];for(let i=0;i<5;i++){s.advance(1);heights.push(receipt(s).heroUltimate.sourceElevationRaw);}assert.deepEqual(heights,[495,795,899,807,519,35]);
 s.advance(2);r=receipt(s);assert.equal(r.heroUltimate.sourceElevationRaw,0);assert.ok(r.heroUltimate.sourceControls.every(t=>t.startsWith('hurt:')));assert.equal(s.minions.attackReadiness(),'restricted');
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('repeated requests reuse the target and preserve active roots, target health and actual cooldown until it expires',()=>{
 const s=create();s.command('minion-hero-ultimate');const target=receipt(s).heroUltimate.targetId;
 assert.match(s.command('minion-hero-ultimate'),/not accepted/);assert.equal(receipt(s).heroUltimate.accepted,1);assert.equal(receipt(s).heroUltimate.pendingRoots,1);
 s.advance(8);const {cooldownMs,targetHealth,targetPositionRaw}=receipt(s).heroUltimate;
 for(let i=0;i<4;i++)assert.match(s.command('minion-hero-ultimate'),/not accepted/);
 const u=receipt(s).heroUltimate;assert.equal(u.attempts,6);assert.equal(u.accepted,1);assert.equal(u.lastAccepted,false);assert.equal(u.targetId,target);assert.equal(s.game.units.length,3);
 assert.equal(u.cooldownMs,cooldownMs);assert.equal(u.targetHealth,targetHealth);assert.deepEqual(u.targetPositionRaw,targetPositionRaw);
 s.advance(630);assert.equal(receipt(s).heroUltimate.cooldownMs,0);assert.match(s.command('minion-hero-ultimate'),/accepted/);assert.equal(receipt(s).heroUltimate.accepted,2);assert.equal(s.game.units.length,3);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('hero, death and range admissions reject ordinary casts without inventing a successful request or resetting the receiver',()=>{
 for(const hero of ['angela','hou-yi']){
  const s=new SimulationSession(config(hero));assert.match(s.command('minion-hero-ultimate'),/Choose Arthur/);assert.equal(s.game.units.length,2);assert.equal(Object.hasOwn(receipt(s),'heroUltimate'),false);
 }
 const dead=create();dead.command('minion-source-die');assert.match(dead.command('minion-hero-ultimate'),/living/);assert.equal(dead.game.units.length,2);
 const s=create();s.command('minion-target-far');assert.match(s.command('minion-hero-ultimate'),/not accepted/);const u=receipt(s).heroUltimate;
 assert.equal(u.accepted,0);assert.equal(u.pendingRoots,0);assert.equal(u.cooldownMs,0);const target=u.targetId;
 s.command('minion-target-near');assert.match(s.command('minion-hero-ultimate'),/accepted/);assert.equal(receipt(s).heroUltimate.accepted,1);assert.equal(receipt(s).heroUltimate.targetId,target);assert.equal(s.game.units.length,3);
});

test('ultimate UI recipes preserve async replay and rewind, while a recorded relocation branch can prevent the minion hit',async()=>{
 const s=create();s.command('minion-hero-ultimate');s.advance(5);s.command('minion-attack');s.advance(3);const recipe=s.toReplay();
 assert.equal((await replaySimulation(recipe,options())).matched,true);const timeline=new SimulationTimeline(s);
 await timeline.seek(7,options());assert.equal(receipt(timeline.session).attacks.cancelledRoots,0);await timeline.seek(8,options());assert.deepEqual(timeline.session.toReplay(),recipe);
 await timeline.seek(6,options());timeline.command('minion-target-far');await timeline.seek(8,options());assert.equal(receipt(timeline.session).attacks.cancelledRoots,0);assert.equal(receipt(timeline.session).sourceHealth,1870);
 await timeline.seek(14,options());assert.equal(receipt(timeline.session).attacks.releases,1);assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
});

test('preparing an ultimate preserves a separately queued Arthur attack input for the next Actor',()=>{
 const s=create();s.command('minion-hero-attack');s.command('minion-hero-ultimate');assert.equal(receipt(s).heroAttack.pending,true);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);s.advance(1);assert.equal(receipt(s).heroAttack.pending,false);assert.equal(receipt(s).heroUltimate.playerRootMs,66);
});
