import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {SimulationSession,SimulationTimeline}=await compileSimulation("export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const create=(hero='hou-yi',duelTarget='hero')=>new SimulationSession({scenario:'hero-duel',hero,duelTarget,seed:42,rank:1,spinTarget:'hero'});

test('nearby duel minions use configured actors, remain stationary and add once per reset',()=>{
  const s=create();assert.equal(s.report().duel.nearbyMinions,undefined);
  s.command('duel-add-minions');const first=s.report().duel.nearbyMinions;
  assert.equal(first.length,4);assert.equal(new Set(first.map(u=>u.id)).size,4);
  assert.deepEqual(first.map(u=>u.team),['blue','blue','red','red']);
  const minions=s.game.sceneState().units.filter(u=>u.kind==='minion');
  assert.ok(minions.every(u=>u.nativeUnitKey==='166000:1'&&u.hp===u.maxHp));
  const positions=minions.map(u=>({...u.pos}));s.command('duel-add-minions');s.advance(30);
  assert.deepEqual(s.game.sceneState().units.filter(u=>u.kind==='minion').map(u=>u.pos),positions);
  assert.deepEqual(s.report().duel.nearbyMinions,first);assert.equal(s.game.sceneState().units.length,6);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});

test('nearby minions reject nonhero targets and dead heroes without changing the duel',()=>{
  for(const kind of ['minion','jungle','tower']){
    const s=create('hou-yi',kind);s.command('duel-add-minions');
    assert.equal(s.report().duel.nearbyMinions,undefined);assert.equal(s.game.sceneState().units.length,2);
  }
  const s=create();s.command('duel-player-die');s.command('duel-add-minions');
  assert.equal(s.report().duel.nearbyMinions,undefined);assert.equal(s.game.sceneState().units.length,2);
});

test('three real attacks bounce onto both nearby enemies for every hero and equipment owner',()=>{
  for(const hero of ['arthur','angela','hou-yi'])for(const owner of ['player','opponent']){
    const s=create(hero);s.command('duel-add-minions');s.command('duel-fund-equipment');
    s.command('duel-buy-equipment',{itemId:'1135',owner});s.advance(1);
    for(let i=0;i<3;i++){s.command(owner==='player'?'duel-attack':'duel-enemy-attack');s.advance(35);}
    const unit=owner==='player'?s.duel.player:s.duel.target,chain=s.game.equipmentSparkforgedState(unit.id).chain;
    assert.equal(chain.damage.delivered,3,`${hero}/${owner}`);assert.equal(chain.flights.length,0);
    for(const minion of s.report().duel.nearbyMinions){
      assert.equal(minion.dead,false);
      assert.equal(minion.health<minion.maximumHealth,minion.team!==unit.team,`${hero}/${owner}/${minion.team}`);
    }
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  }
});

test('nearby-minion commands replay through active flight and rewind removes and restores the group',async()=>{
  const s=create();s.advance(1);s.command('duel-add-minions');s.command('duel-fund-equipment');
  s.command('duel-buy-equipment',{itemId:'1135',owner:'player'});s.advance(1);
  for(let i=0;i<2;i++){s.command('duel-attack');s.advance(35);}s.command('duel-attack');
  let active;
  for(let i=0;i<35;i++){
    s.advance(1);const chain=s.game.equipmentSparkforgedState().chain;
    if(chain.flights.length){active=s.toReplay();break;}
  }
  assert.ok(active,'must observe a moving or pending-retarget chain');
  assert.equal(SimulationSession.fromReplay(active).matched,true);
  const timeline=new SimulationTimeline(s),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};
  await timeline.seek(0,options);assert.equal(timeline.session.report().duel.nearbyMinions,undefined);
  await timeline.seek(active.frames,options);assert.deepEqual(timeline.session.toReplay(),active);
});
