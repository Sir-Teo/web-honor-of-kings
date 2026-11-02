import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {EQUIPMENT,SimulationSession,SimulationTimeline,replaySimulation,validateReplay}=await compileSimulation("export{EQUIPMENT}from'./items';export{SimulationSession,validateReplay}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';");
const config=(target='hero')=>({scenario:'hero-duel',hero:'angela',seed:1,rank:1,spinTarget:'hero',...(target==='hero'?{}:{duelTarget:target})});
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});
const select=(itemId,owner='player')=>({itemId,owner});
test('catalog commands use real recipes and owner transactions without adding item-specific replay kinds',()=>{
 const s=new SimulationSession(config());assert.equal(Object.hasOwn(s.report().duel,'catalogEquipment'),false);s.command('duel-fund-equipment');
 assert.match(s.command('duel-buy-equipment',select('1243')),/Player bought/);assert.match(s.command('duel-buy-equipment',select('1231')),/Player bought Void Staff/);
 assert.deepEqual(s.duel.player.inventory,['1231']);assert.equal(s.report().duel.catalogEquipment.player.penetration.magicalPercent,4500);
 assert.match(s.command('duel-buy-equipment',select('1114','opponent')),/Opponent bought/);assert.deepEqual(s.duel.target.inventory,['1114']);
 assert.equal(s.report().duel.catalogEquipment.opponent.recovery.physicalRateRaw,800);assert.equal(s.report().duel.catalogEquipment.player.recovery.physicalRateRaw,0);
 assert.match(s.command('duel-sell-equipment',select('1114','opponent')),/Opponent sold/);assert.deepEqual(s.duel.target.inventory,[]);assert.deepEqual(s.duel.player.inventory,['1231']);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('every catalog item is available through the same command and existing Game quote',()=>{
 assert.equal(EQUIPMENT.length,117);
 for(const item of EQUIPMENT){
  const s=new SimulationSession(config());for(let i=0;i<4;i++)s.command('duel-fund-equipment');
  const quote=s.game.getEquipmentQuote(item.id),before=s.duel.player.gold,message=s.command('duel-buy-equipment',select(item.id));
  assert.equal(s.duel.player.inventory.includes(item.id),quote.canBuy,item.id+': '+message);if(!quote.canBuy)continue;
  assert.equal(s.duel.player.gold,before-quote.price,item.id);assert.match(s.command('duel-sell-equipment',select(item.id)),/Player sold/);assert.deepEqual(s.duel.player.inventory,[]);
 }
});
test('catalog payloads are validated before commands can mutate currency, state or rewind history',async()=>{
 const s=new SimulationSession(config());s.advance(10);const timeline=new SimulationTimeline(s);await timeline.seek(0,options());const before=timeline.session.toReplay();
 for(const [kind,payload] of [['duel-buy-equipment',undefined],['duel-sell-equipment',{itemId:'999999',owner:'player'}],['duel-buy-equipment',{itemId:1231,owner:'player'}],['duel-buy-equipment',{itemId:'1231',owner:'all'}],['duel-attack',select('1231')]]){
  assert.throws(()=>timeline.command(kind,payload),/equipment|Equipment|Catalog/);assert.deepEqual(timeline.session.toReplay(),before);assert.equal(timeline.recordedThrough,10);
 }
 const replay={version:1,config:config(),frames:0,commands:[{frame:0,kind:'duel-buy-equipment'}]};assert.throws(()=>validateReplay(replay),/equipment selection/);
 assert.throws(()=>validateReplay({...replay,commands:[{frame:0,kind:'duel-buy-equipment',equipment:select('1231','enemy')}]}),/owner/);
 assert.throws(()=>validateReplay({...replay,config:{...config(),scenario:'world'},commands:[{frame:0,kind:'duel-buy-equipment',equipment:select('1231')}]}),/does not belong/);
});
test('selected item/owner are copied at admission, replay export and report boundaries',()=>{
 const s=new SimulationSession(config());s.command('duel-fund-equipment');const input=select('1231');s.command('duel-buy-equipment',input);input.itemId='1114';input.owner='opponent';
 const replay=s.toReplay(),last=replay.commands.at(-1);assert.deepEqual(last.equipment,select('1231'));last.equipment.itemId='1114';
 const report=s.report();report.commands.at(-1).equipment.owner='opponent';assert.deepEqual(s.toReplay().commands.at(-1).equipment,select('1231'));
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
});
test('rejected purchase, missing sale and nonhero owner preserve Game rules and replay cleanly',()=>{
 const s=new SimulationSession(config()),gold=s.duel.player.gold;assert.match(s.command('duel-buy-equipment',select('1231')),/Not enough gold/);assert.equal(s.duel.player.gold,gold);
 assert.match(s.command('duel-sell-equipment',select('1231')),/No Void Staff/);assert.equal(s.duel.player.gold,gold);
 assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
 for(const target of ['minion','jungle','tower']){
  const other=new SimulationSession(config(target)),before=other.duel.player.gold;assert.match(other.command('duel-buy-equipment',select('1114','opponent')),/requires a hero/);
  assert.equal(other.duel.player.gold,before);assert.equal(Object.hasOwn(other.report().duel,'catalogEquipment'),false);assert.equal(SimulationSession.fromReplay(other.toReplay()).matched,true);
 }
});
test('catalog transactions and combat retain payloads through async replay, rewind and branching',async()=>{
 const s=new SimulationSession(config());s.command('duel-fund-equipment');s.command('duel-buy-equipment',select('1231'));s.command('duel-buy-equipment',select('1114','opponent'));
 s.command('duel-s1');s.advance(20);s.command('duel-sell-equipment',select('1231'));const replay=s.toReplay();assert.equal((await replaySimulation(replay,options())).matched,true);
 const timeline=new SimulationTimeline(s);await timeline.seek(0,options());assert.deepEqual(timeline.session.duel.player.inventory,['1231']);await timeline.seek(20,options());assert.deepEqual(timeline.session.toReplay(),replay);
 await timeline.seek(10,options());timeline.command('duel-buy-equipment',select('1113'));assert.equal(timeline.recordedThrough,10);await timeline.seek(20,options());
 assert.deepEqual(timeline.session.duel.player.inventory,['1231','1113']);assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
});
