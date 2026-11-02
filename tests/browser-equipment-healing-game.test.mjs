import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,BrowserEquipmentHealing,nativeHealingWithPercent35,nativeHealingMinimum,nativeOrdinaryLifestealPrepared,SimulationSession,SimulationTimeline}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{BrowserEquipmentHealing}from'./browser-equipment-healing';export{nativeHealingWithPercent35,nativeHealingMinimum}from'./native-healing';export{nativeOrdinaryLifestealPrepared}from'./native-lifesteal';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const proof=JSON.parse(read('public/reference/native-combat/healing-reduction.json'));
const frame=(g,ms=66)=>g.updateProjectiles(ms/1000,ms);
function fixture(hero='angela',item='11210'){
  const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.gold=30000;
  const t=g.createUnit('hero','red',sourceToSimulation({x:-18.5,z:-20}),{heroId:hero==='arthur'?'angela':'arthur',hp:10000,maxHp:10000,armor:0,magicArmor:0});t.gold=30000;
  if(item)assert.equal(g.buyItem(item),true);return{g,p,t};
}
const hit=(f,id=142000,slot=0)=>{f.g.equipmentProcDeltaMs=66;f.g.applyDamageAmount(f.p,f.t,10,slot,undefined,id);f.g.equipmentProcDeltaMs=0;};
const percent=f=>f.g.equipmentHealingState(f.t.id).percent35;
test('Property35 healing agrees with retained whole native consumer fixtures including signed overflow',()=>{
  let checked=0;
  for(const f of proof.consumerFixtures){
    const m=f.modifiers;if(m.percent43||m.flat35||m.flat43||m.event89.length)continue;
    const i=f.input,nominal=nativeOrdinaryLifestealPrepared({...i,rateRaw:i.rate9},true);
    assert.equal(nativeHealingMinimum(nominal,nativeHealingWithPercent35(nominal,m.percent35)),f.requests[0]?.amount??0,JSON.stringify(f));checked++;
  }
  assert.ok(checked>=5);
});
test('proc profiles keep exact source receipts and original selector override12',async()=>{
  const {BROWSER_EQUIPMENT_PROC_PROFILE:p}=await import('../src/browser-equipment-proc-profile.ts');
  assert.equal(createHash('sha256').update(read('public'+p.proofUrl)).digest('hex'),p.proofSha256);
  assert.deepEqual(p.rootMasks,{911300:1,911302:30});assert.equal(p.categoryOverrides[169030],12);assert.equal(p.categoryOverrides[169050],12);
  for(const name of ['healing-proc','healing-entry','proc-selector','rule4']){
    const d=JSON.parse(read('public/reference/native-equipment/'+name+'.json'));
    for(const dep of d.dependencies)assert.equal(createHash('sha256').update(read(dep.path??('public'+dep.url))).digest('hex'),dep.sha256,dep.path??dep.url);
  }
});
test('fresh child entry, inclusive duration, queued replacement and independent child IDs preserve their own contributions',()=>{
  const e=new BrowserEquipmentHealing('target:1');e.request(911301,1,0);assert.equal(e.healingPercent64(),0);
  e.advance(66);assert.equal(e.healingPercent64(),-3500);e.request(911301,2,66);assert.equal(e.healingPercent64(),-7000);
  e.request(911303,1,66);assert.equal(e.healingPercent64(),-10500);e.flushStops();assert.equal(e.healingPercent64(),-7000);
  assert.deepEqual(e.inspect().effects.map(x=>[x.combineId,x.sourceId,x.currentMs]),[[911301,2,66],[911303,1,66]]);
  e.advance(2434);e.flushStops();assert.equal(e.healingPercent64(),-7000,'exact2500 remains active');
  e.advance(1);assert.equal(e.healingPercent64(),-7000,'expiry queues Leave');e.flushStops();assert.equal(e.healingPercent64(),0);assert.equal(e.empty(),true);
});
test('both items cache source ownership and trigger before shields with distinct basic and skill children',()=>{
  for(const item of ['11210','12211']){
    const f=fixture('angela',item);f.t.shield=1000;hit(f);assert.equal(f.t.hp,10000);assert.equal(percent(f),-3500);
    hit(f,142100,1);assert.equal(percent(f),-7000);f.g.flushTargetActionStops('post');assert.equal(percent(f),-7000);
    assert.deepEqual(f.g.equipmentHealingState(f.t.id).effects.map(e=>e.combineId),[911301,911303]);
    assert.equal(f.g.equipmentHealingState(f.p.id).enabled,true);assert.equal(f.g.equipmentHealingState(f.p.id).percent35,0);
  }
});
test('all ordinary hero attacks apply healing reduction through real release and impact paths',()=>{
  for(const hero of ['arthur','angela','hou-yi']){
    const f=fixture(hero);f.g.basicAttack(f.p,f.t);for(let i=0;i<20;i++)frame(f.g);
    assert.equal(percent(f),-3500,hero);assert.ok(f.g.equipmentHealingState(f.t.id).effects[0].currentMs>0);
  }
});
test('selector12 extras and standalone passives do not masquerade as basic or skill triggers',()=>{
  for(const id of [169030,169050,142900,166141,0,999999]){const f=fixture();hit(f,id);assert.equal(percent(f),0,String(id));}
  for(const [id,slot] of [[166200,2],[169300,3],[142200,2],[166310,3],[169031,0]]){
    const f=fixture();hit(f,id,slot);assert.equal(percent(f),-3500,String(id));
  }
});
test('unique shared passives do not multiply with both items; sale stops future procs and retains existing timed effects',()=>{
  const f=fixture();assert.equal(f.g.buyItem('12211'),true);hit(f);assert.equal(percent(f),-3500);
  f.g.sellItem(f.p.inventory.indexOf('11210'));assert.equal(f.g.equipmentHealingState(f.p.id).enabled,true);
  hit(f);f.g.flushTargetActionStops('post');assert.equal(percent(f),-3500);
  f.g.sellItem(f.p.inventory.indexOf('12211'));assert.equal(f.g.equipmentHealingState(f.p.id).enabled,false);
  const before=f.g.equipmentHealingState(f.t.id).effects;hit(f);assert.deepEqual(f.g.equipmentHealingState(f.t.id).effects,before);
  for(let i=0;i<38;i++)frame(f.g);assert.equal(percent(f),0);assert.equal(f.g.equipmentHealingTargets.size,0);
});
test('proc ownership is sampled at impact independently of the released lifesteal snapshot',()=>{
  for(const owned of [false,true]){
    const f=fixture('angela',owned?'11210':null);f.g.basicAttack(f.p,f.t);
    for(let i=0;i<10&&!f.g.projectiles.length;i++)frame(f.g);assert.ok(f.g.projectiles.length);
    if(owned)f.g.sellItem(f.p.inventory.indexOf('11210'));else assert.equal(f.g.buyItem('11210'),true);
    for(let i=0;i<20;i++)frame(f.g);assert.equal(percent(f),owned?0:-3500);
  }
});
test('source sale and death retain target timing; target death and life replacement clear all contributions',()=>{
  const f=fixture();hit(f);f.p.dead=true;frame(f.g);assert.equal(percent(f),-3500);
  f.t.dead=true;f.g.flushTargetActionStops('post');assert.equal(f.g.equipmentHealingTargets.size,0);
  f.p.dead=f.t.dead=false;hit(f);assert.equal(percent(f),-3500);
  f.g.jungleActorLives.set(f.t,(f.g.jungleActorLives.get(f.t)??1)+1);assert.equal(percent(f),0);f.g.flushTargetActionStops('pre');assert.equal(f.g.equipmentHealingTargets.size,0);
});
test('source-owned live hero admission rejects target-only inventory, allies, dead actors and nonhero recipients',()=>{
  const f=fixture('angela',null);assert.equal(f.g.buyItem('11210',f.t.id),true);hit(f);assert.equal(percent(f),0);
  assert.equal(f.g.buyItem('11210'),true);
  for(const mutate of [()=>{f.p.dead=true;},()=>{f.p.dead=false;f.t.team=f.p.team;},()=>{f.t.team='red';f.t.dead=true;},()=>{f.t.dead=false;f.t.heroId=undefined;}]){mutate();hit(f);assert.equal(f.g.equipmentHealingTargets.size,0);}
});
test('debuffed lifesteal reduces the healing actor, preserves damage and restores the amount after expiry',()=>{
  for(const magic of [false,true]){
    const f=fixture();f.t.hp=1000;assert.equal(f.g.buyItem(magic?'1217':'1114',f.t.id),true);hit(f);
    const type=magic?1:0,id=magic?142100:166000,heal=()=>f.g.applyDamageAmount(f.t,f.p,1000,0,f.g.captureOrdinaryLifesteal(f.t,type),id,type);
    const before=f.t.hp;heal();const reduced=f.t.hp-before;assert.ok(reduced>0);
    f.g.advanceEquipmentHealingActions(2500);f.g.flushTargetActionStops('post');const after=f.t.hp;heal();const full=f.t.hp-after;
    assert.equal(reduced,nativeHealingWithPercent35(full,-3500));assert.ok(full>reduced);
  }
});
test('Arthur passive entry and periodic healing use the active Property35 service',()=>{
  const f=fixture('arthur');f.p.hp=1000;assert.equal(f.g.buyItem('12211',f.t.id),true);
  f.g.equipmentProcDeltaMs=66;f.g.applyDamageAmount(f.t,f.p,0,0,undefined,142000);f.g.equipmentProcDeltaMs=0;
  f.g.advanceArthurPassive(f.p,1);assert.equal(f.p.hp,1065);
  f.g.advanceArthurPassive(f.p,1999);assert.equal(f.p.hp,1130);
  f.g.advanceEquipmentHealingActions(2500);f.g.flushTargetActionStops('post');f.g.advanceArthurPassive(f.p,2000);assert.equal(f.p.hp,1230);
});
test('real active skills select skill children; charged and volley basic roots keep their basic category',()=>{
  for(const [hero,command,basic] of [['arthur','duel-s1',true],['arthur','duel-s2',false],['arthur','duel-r',false],['angela','duel-s1',false],['angela','duel-s2',false],['angela','duel-r',false],['hou-yi','duel-s1',true],['hou-yi','duel-s2',false],['hou-yi','duel-r',false]]){
    const s=new SimulationSession({scenario:'hero-duel',hero,seed:1,rank:6,spinTarget:'hero'});
    s.command('duel-fund-equipment');s.command('duel-buy-venomous-staff');s.command(command);if(basic)s.command('duel-attack');s.advance(20);
    const state=s.report().duel.healingReduction.target;assert.ok(state.effects.some(e=>e.combineId===(basic?911301:911303)),hero+command);
  }
});
test('Recovery and fountain HP are reduced while mana and ordinary HP regeneration remain unchanged',()=>{
  const f=fixture('arthur');f.p.hp=1000;assert.equal(f.g.buyItem('12211',f.t.id),true);
  f.g.equipmentProcDeltaMs=66;f.g.applyDamageAmount(f.t,f.p,0,0,undefined,142000);f.g.equipmentProcDeltaMs=0;
  f.g.recoveryHost().heal(f.g.jungleLifeId(f.p),{amount:100});assert.equal(f.p.hp,1065);
  const baseline=fixture('arthur',null);baseline.p.hp=f.p.hp;f.g.advanceHeroRegeneration(f.p,5000);baseline.g.advanceHeroRegeneration(baseline.p,5000);
  assert.equal(f.p.hp,baseline.p.hp);
  const fp=fixture('angela');fp.p.hp=1000;fp.p.mana=100;fp.p.pos={...fp.p.spawn};assert.equal(fp.g.buyItem('11210',fp.t.id),true);
  fp.g.equipmentProcDeltaMs=66;fp.g.applyDamageAmount(fp.t,fp.p,0,0,undefined,166000);fp.g.equipmentProcDeltaMs=0;
  const bp=fixture('angela',null);bp.p.hp=1000;bp.p.mana=100;bp.p.pos={...bp.p.spawn};
  fp.g.advanceFountain(1000);bp.g.advanceFountain(1000);
  assert.ok(bp.p.hp>1000);assert.equal(fp.p.hp-1000,nativeHealingWithPercent35(bp.p.hp-1000,-3500));assert.equal(fp.p.mana,bp.p.mana);
});
test('duel healing reduction controls replay, rewind and expiry through real gameplay',async()=>{
  for(const item of ['mortal-punisher','venomous-staff']){
    const s=new SimulationSession({scenario:'hero-duel',hero:'angela',seed:1,rank:1,spinTarget:'hero'});assert.equal(Object.hasOwn(s.report().duel,'healingReduction'),false);
    s.command('duel-fund-equipment');assert.match(s.command('duel-buy-'+item),/Bought/);s.command('duel-opponent-buy-lifesteal');s.command('duel-target-half-health');s.command('duel-player-low-health');s.command('duel-attack');s.advance(12);
    assert.equal(s.report().duel.healingReduction.target.percent35,-3500);s.command('duel-enemy-attack');s.advance(15);assert.ok(s.report().duel.opponentEquipment.healedPhysical>0);
    const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);
    const timeline=new SimulationTimeline(s),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};await timeline.seek(0,options);await timeline.seek(27,options);assert.deepEqual(timeline.session.toReplay(),replay);
    s.command('duel-sell-'+item);s.advance(60);assert.equal(s.report().duel.healingReduction.target.percent35,0);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  }
});
