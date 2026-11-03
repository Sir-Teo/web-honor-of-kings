import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';

const {SimulationSession,SimulationTimeline,sourceToSimulation}=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';export{sourceToSimulation}from'./native-layout';");
const config=(hero='hou-yi',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:1,rank:1,spinTarget:'hero'});
function tick(g,ms=66){assert.equal(g.updateNativeLogic(ms),true);assert.equal(g.updateNativeActors(ms),true);}
function fixture(hero='hou-yi',kind='hero'){
  const s=new SimulationSession(config(hero,kind)),g=s.game,p=s.duel.player,t=s.duel.target;
  p.gold=t.gold=50000;assert.equal(g.buyItem('1135'),true);tick(g);t.hp=t.maxHp=10000;t.magicArmor=0;
  return{s,g,p,t};
}
function hit(f,source=f.p,target=f.t,options){f.g.applyDamageAmount(source,target,0,0,undefined,source.heroId==='arthur'?166000:source.heroId==='angela'?142000:169000,0,options);}
function arm(f){hit(f);hit(f);hit(f);}
function step(g,ms=66){g.advanceSparkforgedActions(ms);g.flushTargetActionStops('post',ms);}
function place(unit,x,z=0){unit.pos=sourceToSimulation({x:x/1000,z:z/1000});unit.nativeElevation=0;}
function candidate(f,id,type,x,z=0){
  const unit={...f.t,id,kind:type===0?'hero':type===2?'tower':'minion',heroId:type===0?f.t.heroId:undefined,
    inventory:[],inventoryInstances:[],hp:10000,maxHp:10000,shield:0,magicArmor:0,armor:0,dummy:true};
  place(unit,x,z);f.g.units.push(unit);return unit;
}
const state=f=>f.g.equipmentSparkforgedState(f.p.id).chain;

test('whole Sparkforged item arms on the third basic-category hit and defers its separate magical child',()=>{
  const f=fixture();const hp=f.t.hp;hit(f);hit(f);
  assert.equal(state(f).mark.layers,2);assert.equal(state(f).damage.requested,0);
  hit(f);assert.equal(state(f).mark.layers,1);assert.equal(state(f).bounceRequests,1);
  assert.equal(state(f).damage.pending,1);assert.equal(f.t.hp,hp);
  assert.equal(f.g.equipmentSparkforgedState().pending,3);
  step(f.g);assert.equal(state(f).damage.hpDamage,160);assert.equal(hp-f.t.hp,280);
  assert.equal(state(f).damage.delivered,1);assert.equal(state(f).flights.length,0);
});

test('Sparkforged births at current source pose and consumes one arrival per update with three effects maximum',()=>{
  const f=fixture();place(f.p,0);place(f.t,3000);const other=candidate(f,1001,1,4000),third=candidate(f,1002,1,5000),fourth=candidate(f,1003,1,6000);
  const packets=[],original=f.g.applyDamageAmount.bind(f.g);
  f.g.applyDamageAmount=(...args)=>{if(args[5]===911352)packets.push(args[1].id);return original(...args);};
  arm(f);let flight=state(f).flights[0];assert.deepEqual(flight.position,{x:1980,y:0,z:0});assert.equal(flight.effectCount,0);
  step(f.g,1000);flight=state(f).flights[0];assert.deepEqual(flight.position,{x:3000,y:0,z:0});assert.equal(flight.effectCount,1);assert.equal(flight.targetId,other.id);
  step(f.g,1000);assert.equal(state(f).flights[0].effectCount,2);assert.equal(state(f).flights[0].targetId,third.id);
  step(f.g,1000);assert.equal(state(f).flights.length,0);step(f.g);
  assert.deepEqual(packets,[f.t.id,other.id,third.id]);assert.equal(fourth.hp,10000);assert.equal(state(f).damage.hpDamage,480);
});

test('Sparkforged whole-item selector prefers a farther hero and excludes previous victims',()=>{
  const f=fixture();place(f.p,0);place(f.t,1500);const near=candidate(f,1001,1,2500),hero=candidate(f,1002,0,5500),fourth=candidate(f,1003,1,0);
  const packets=[],original=f.g.applyDamageAmount.bind(f.g);f.g.applyDamageAmount=(...args)=>{if(args[5]===911352)packets.push(args[1].id);return original(...args);};
  arm(f);assert.equal(state(f).flights[0].targetId,hero.id);
  for(let i=0;i<8;i++)step(f.g);
  assert.deepEqual(packets,[f.t.id,hero.id,near.id]);assert.equal(fourth.hp,10000);
  assert.equal(state(f).damage.requested,3);assert.equal(state(f).damage.delivered,3);
});

test('Sparkforged rejects the strict5000 radius boundary, structures and friendly candidates',()=>{
  const f=fixture();place(f.p,0);place(f.t,1500);
  const boundary=candidate(f,1001,0,6500),organ=candidate(f,1002,2,1600),friend=candidate(f,1003,0,1600);friend.team=f.p.team;
  arm(f);assert.equal(state(f).flights[0].targetId,null);assert.equal(state(f).flights[0].stopped,false);
  step(f.g);assert.equal(state(f).flights.length,0);assert.equal(state(f).damage.delivered,1);
  for(const unit of[boundary,organ,friend])assert.equal(unit.hp,10000);
});

test('Sparkforged marker suppresses the next mark until the shared stop drain and permits another cycle',()=>{
  const f=fixture();arm(f);step(f.g);assert.equal(state(f).marker.stopRequested,false);
  hit(f);assert.equal(state(f).marker.stopRequested,true);assert.equal(state(f).mark.layers,1);
  hit(f);assert.equal(state(f).mark.layers,1);f.g.flushTargetActionStops('post',66);
  hit(f);assert.equal(state(f).mark.layers,2);hit(f);assert.equal(state(f).markTriggers,2);assert.equal(state(f).bounceRequests,2);
});

test('Sparkforged live level and penetration bind when the deferred bounce damage enters',()=>{
  const f=fixture();arm(f);while(f.p.level<15)f.g.gainXp(f.p,f.p.xpNext-f.p.xp);
  f.g.buyItem('1231');f.g.buyItem('1424');f.g.buyItem('1421',f.t.id);f.t.magicArmor=600;
  assert.deepEqual(f.g.captureMagicPenetration(f.p),{flat:120,percent:4500});
  step(f.g);assert.deepEqual(state(f).damage.latest,{sourceLevel:15,raw:400,postArmor:277,hpDamage:277});
});

test('Sparkforged bounce uses50% magical lifesteal and fully shielded damage does not heal',()=>{
  for(const shield of[0,1000]){
    const f=fixture();f.g.buyItem('1217');while(f.p.level<15)f.g.gainXp(f.p,f.p.xpNext-f.p.xp);f.p.hp=1000;f.t.shield=shield;
    arm(f);step(f.g);assert.equal(state(f).damage.hpDamage,shield?0:400);
    assert.equal(f.p.hp,shield?1000:1025);
    if(!shield){assert.equal(f.g.renderState().magicalLifesteal.latest.combineId,911352);assert.equal(f.g.renderState().magicalLifesteal.latest.coefficientRaw,5000);}
  }
});

test('Sparkforged failed immune child still consumes a hop and later admitted victims receive damage',()=>{
  const f=fixture();place(f.p,0);place(f.t,1500);const immune=candidate(f,1001,1,2500),last=candidate(f,1002,1,3500);immune.immune=10;
  arm(f);for(let i=0;i<6;i++)step(f.g);
  assert.equal(immune.hp,10000);assert.equal(last.hp,9840);assert.equal(state(f).damage.requested,3);
  assert.equal(state(f).damage.delivered,2);assert.equal(state(f).damage.discarded,1);
});

test('Sparkforged queued bounce survives source sale/death and discards changed target lives or immunity',()=>{
  const f=fixture();arm(f);f.g.sellItem(0);f.p.dead=true;step(f.g);
  assert.equal(state(f).damage.hpDamage,160);assert.equal(f.g.equipmentSparkforgedState().roots,null);
  assert.deepEqual(f.g.sceneState().sparkforgedBeams.map(beam=>[beam.sourceId,beam.targetId]),[[f.p.id,f.t.id]]);
  f.t.dead=true;assert.equal(f.g.sceneState().sparkforgedBeams.length,1,'Death alone is not invisibility');
  f.g.jungleActorLives.set(f.t,2);assert.equal(f.g.sceneState().sparkforgedBeams.length,0,'Replacement life rejects the old beam');
  for(const change of['dead','life','immune']){
    const x=fixture();arm(x);if(change==='dead')x.t.dead=true;else if(change==='immune')x.t.immune=1;else x.g.jungleActorLives.set(x.t,2);
    step(x.g);assert.equal(state(x).damage.discarded,1,change);assert.equal(state(x).damage.hpDamage,0,change);
  }
});

test('Sparkforged changed destination life stops an in-flight chain without requesting a victim packet',()=>{
  const f=fixture();place(f.p,0);place(f.t,6000);arm(f);assert.equal(state(f).damage.requested,0);
  f.g.jungleActorLives.set(f.t,2);step(f.g);assert.equal(state(f).flights.length,0);assert.equal(state(f).damage.requested,0);
});

test('Sparkforged suppresses equipment recursion for actual bounce packets',()=>{
  const f=fixture();f.g.buyItem('1126');f.g.buyItem('11210');tick(f.g);f.t.magicArmor=0;
  let calls=0;const original=f.g.applyEquipmentHealingProc.bind(f.g);f.g.applyEquipmentHealingProc=(...args)=>{calls++;return original(...args);};
  arm(f);for(let i=0;i<3;i++)step(f.g);
  assert.equal(calls,3);assert.equal(f.g.equipmentDoomsdayState().requested,6);
  assert.equal(f.g.equipmentSparkforgedState().requested,3);assert.equal(state(f).bounceRequests,1);assert.equal(state(f).damage.delivered,1);
});

test('Sparkforged duplicates retain one chain root and pause preserves pending damage and motion',()=>{
  const f=fixture();f.g.buyItem('1135');assert.equal(state(f).roots.registeredChildren.length,1);
  arm(f);const before=JSON.stringify(f.g.equipmentSparkforgedState());f.g.paused=true;
  assert.equal(f.g.updateNativeLogic(66),false);assert.equal(JSON.stringify(f.g.equipmentSparkforgedState()),before);
  f.g.paused=false;tick(f.g);assert.equal(state(f).damage.delivered,1);assert.equal(state(f).bounceRequests,1);
});

test('all three heroes trigger the whole-item bounce through real attacks and preserve completed/pending replay state',()=>{
  for(const hero of['arthur','angela','hou-yi']){
    const s=new SimulationSession(config(hero));for(let i=0;i<4;i++)s.command('duel-fund-equipment');s.command('duel-buy-equipment',{itemId:'1135',owner:'player'});s.advance(1);
    for(let i=0;i<3;i++){s.command('duel-attack');s.advance(35);}
    const chain=s.game.equipmentSparkforgedState().chain;assert.ok(chain.markTriggers>=1,hero);assert.ok(chain.damage.delivered>=1,hero);
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true,hero);
  }
});

test('Sparkforged active multi-owner state survives rewind and deterministic replay',async()=>{
  const s=new SimulationSession(config());
  for(let i=0;i<4;i++)s.command('duel-fund-equipment');
  for(const owner of['player','opponent'])s.command('duel-buy-equipment',{itemId:'1135',owner});s.advance(1);
  for(let i=0;i<3;i++){s.command('duel-attack');s.command('duel-enemy-attack');s.advance(35);}
  assert.ok(s.game.equipmentSparkforgedState().chain.damage.delivered>0);assert.ok(s.game.equipmentSparkforgedState(s.duel.target.id).chain.damage.delivered>0);
  const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);
  const timeline=new SimulationTimeline(s),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};
  await timeline.seek(0,options);await timeline.seek(replay.frames,options);assert.deepEqual(timeline.session.toReplay(),replay);
});
