import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,SimulationSession,SimulationTimeline}=await compileSimulation("export{Game}from'./game';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const config=(hero='angela',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:1,rank:1,spinTarget:'hero'});
function fixture(hero='arthur'){
  const g=new Game(hero),p=g.player,t=g.units.find(u=>u.kind==='hero'&&u.team==='red'&&u.heroId!==hero);p.gold=t.gold=30000;return{g,p,t};
}
const view=u=>({inventory:[...u.inventory],instances:u.inventoryInstances.map(i=>({...i})),gold:u.gold,hp:u.hp,maxHp:u.maxHp,mana:u.mana,maxMana:u.maxMana,attack:u.attack,power:u.power,armor:u.armor,magicArmor:u.magicArmor,boots:u.bootMovementEffects.map(e=>({...e}))});
const rescale=(current,oldMax,newMax)=>Math.floor((current*newMax+Math.floor(oldMax/2))/oldMax);
test('hero equipment owners keep currency, recipe consumption, item identities and recovery rates separate',()=>{
  const {g,p,t}=fixture();assert.equal(g.buyItem('1114'),true);const player=view(p);
  assert.deepEqual(g.getEquipmentQuote('1114'),g.getEquipmentQuote('1114',p.id));
  assert.equal(g.buyItem('1114',t.id),true);const targetKey=t.inventoryInstances[0].key;assert.notEqual(targetKey,p.inventoryInstances[0].key);
  assert.equal(g.equipmentRecoveryState(p.id).physicalRateRaw,800);assert.equal(g.equipmentRecoveryState(t.id).physicalRateRaw,800);
  assert.equal(g.getEquipmentQuote('1158',t.id).price,500);assert.equal(g.buyItem('1158',t.id),true);
  assert.deepEqual(t.inventory,['1158']);assert.notEqual(t.inventoryInstances[0].key,targetKey);assert.equal(g.equipmentRecoveryState(t.id).physicalRateRaw,1200);
  assert.deepEqual(view(p),player);assert.equal(g.sellItem(0,t.id),true);assert.equal(g.equipmentRecoveryState(t.id).physicalRateRaw,0);
  assert.equal(g.equipmentRecoveryState(p.id).physicalRateRaw,800);assert.deepEqual(view(p),player);
});
test('owner-selected HP and mana pools rescale through purchase and sale without touching the player',()=>{
  const {g,p,t}=fixture();t.hp=1000;t.mana=100;const player=view(p),before=view(t);
  assert.equal(g.buyItem('1236',t.id),true);assert.equal(t.maxHp,before.maxHp+600);assert.equal(t.maxMana,before.maxMana+300);
  assert.equal(t.hp,rescale(before.hp,before.maxHp,t.maxHp));assert.equal(t.mana,rescale(before.mana,before.maxMana,t.maxMana));
  const bought=view(t);assert.equal(g.sellItem(0,t.id),true);
  assert.equal(t.hp,rescale(bought.hp,bought.maxHp,t.maxHp));assert.equal(t.mana,rescale(bought.mana,bought.maxMana,t.maxMana));assert.deepEqual(view(p),player);
  const noEnergy=fixture('angela');noEnergy.t=noEnergy.g.units.find(u=>u.kind==='hero'&&u.team==='red'&&u.heroId==='arthur');assert.ok(noEnergy.t);noEnergy.t.gold=30000;assert.equal(noEnergy.g.buyItem('1236',noEnergy.t.id),true);assert.equal(noEnergy.t.maxMana,0);assert.equal(noEnergy.t.mana,0);
});
test('boot-group history and cooldown equipment accumulators belong to the selected actor',()=>{
  const {g,p,t}=fixture();assert.equal(g.buyItem('1421'),true);const player=view(p);
  assert.equal(g.buyItem('1423',t.id),true);assert.equal(g.equipmentCooldownExtra54.get(t),1500);assert.equal(g.equipmentCooldownExtra54.get(p),0);
  assert.equal(t.bootMovementEffects.filter(e=>e.active).length,1);assert.equal(t.nextBootEffectSequence,1);assert.deepEqual(view(p),player);
  assert.equal(g.buyItem('1424',t.id),true);assert.equal(t.bootMovementEffects.filter(e=>e.active).length,1);assert.deepEqual(view(p),player);
  assert.equal(g.sellItem(t.inventory.indexOf('1423'),t.id),true);assert.equal(g.equipmentCooldownExtra54.get(t),0);assert.deepEqual(view(p),player);
});
test('invalid or departed owners, rejected quotes and inconsistent histories cannot mutate another hero',()=>{
  const {g,p,t}=fixture(),player=view(p),target=view(t),tower=g.units.find(u=>u.kind==='tower');
  for(const id of [-1,999999,NaN,tower.id]){assert.equal(g.getEquipmentQuote('1114',id).canBuy,false);assert.equal(g.buyItem('1114',id),false);assert.equal(g.sellItem(0,id),false);assert.equal(g.equipmentRecoveryState(id),undefined);}
  assert.deepEqual(view(p),player);assert.deepEqual(view(t),target);
  t.gold=0;assert.equal(g.buyItem('1114',t.id),false);assert.deepEqual(view(p),player);assert.deepEqual(t.inventory,[]);
  t.gold=30000;t.inventory=['1114'];assert.throws(()=>g.buyItem('1113',t.id),/without explicit item-instance/);assert.deepEqual(view(p),player);
  g.units=g.units.filter(u=>u!==t);assert.equal(g.buyItem('1114',t.id),false);assert.deepEqual(view(p),player);
});
test('dead opponent purchases retain zero HP while preserving ordinary item and pool rules',()=>{
  const {g,p,t}=fixture(),player=view(p);t.dead=true;t.hp=0;const max=t.maxHp;
  assert.equal(g.buyItem('1236',t.id),true);assert.equal(t.maxHp,max+600);assert.equal(t.hp,0);
  assert.equal(g.sellItem(0,t.id),true);assert.equal(t.maxHp,max);assert.equal(t.hp,0);assert.deepEqual(view(p),player);
});
test('each hero opponent heals through its real counterattack with separate per-source totals and sale',()=>{
  for(const hero of ['arthur','angela','hou-yi']){
    const s=new SimulationSession(config(hero)),g=s.game,p=s.duel.player,t=s.duel.target;
    assert.match(s.command('duel-opponent-buy-lifesteal'),/Opponent bought/);s.command('duel-target-half-health');s.command('duel-player-low-health');
    const before=t.hp,player=p.hp;s.command('duel-enemy-attack');s.advance(20);
    const report=s.report().duel;assert.ok(p.hp<player,hero+' counterattack damages player');assert.ok(t.hp>before,hero+' opponent recovers');
    assert.equal(t.hp-before,report.opponentEquipment.healedPhysical);assert.equal(report.opponentEquipment.physicalRateRaw,800);
    assert.equal(report.playerEquipmentRecovery.healedPhysical,0);assert.deepEqual(p.inventory,[]);
    assert.match(s.command('duel-opponent-sell-lifesteal'),/Opponent sold/);s.advance(40);const noItem=t.hp;s.command('duel-enemy-attack');s.advance(20);assert.equal(t.hp,noItem);
    assert.equal(g.equipmentRecoveryState(t.id).physicalRateRaw,0);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  }
});
test('funding, two-sided recovery and opponent sale survive replay and asynchronous rewind',async()=>{
  const s=new SimulationSession(config()),initial=s.report().duel;
  assert.equal(Object.hasOwn(initial,'opponentEquipment'),false);s.command('duel-fund-equipment');
  assert.equal(s.duel.player.gold,initial.player.gold+3000);assert.equal(s.duel.target.gold,initial.target.gold+3000);
  s.command('duel-buy-lifesteal');s.command('duel-opponent-buy-lifesteal');s.command('duel-target-half-health');s.command('duel-player-low-health');
  s.command('duel-attack');s.command('duel-enemy-attack');s.advance(20);s.command('duel-opponent-sell-lifesteal');
  const d=s.report().duel;assert.ok(d.playerEquipmentRecovery.healedPhysical>0);assert.ok(d.opponentEquipment.healedPhysical>0);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  const replay=s.toReplay(),timeline=new SimulationTimeline(s),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};
  await timeline.seek(0,options);await timeline.seek(20,options);assert.deepEqual(timeline.session.toReplay(),replay);
});
test('nonhero opponents reject equipment, accept half-health preparation and leave old report shape intact',()=>{
  for(const kind of ['minion','jungle','tower']){
    const s=new SimulationSession(config('angela',kind)),before=s.duel.target.gold;
    assert.match(s.command('duel-opponent-buy-lifesteal'),/requires a hero/);assert.match(s.command('duel-opponent-sell-lifesteal'),/requires a hero/);
    assert.equal(Object.hasOwn(s.report().duel,'opponentEquipment'),false);s.command('duel-fund-equipment');assert.equal(s.duel.target.gold,before);
    s.command('duel-target-half-health');assert.equal(s.duel.target.hp,Math.trunc(s.duel.target.maxHp/2));assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  }
});
