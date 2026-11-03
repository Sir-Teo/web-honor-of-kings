import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {BROWSER_SPARKFORGED_PROFILE as P} from '../src/browser-sparkforged-profile.ts';

const {BrowserEquipmentAttackEffects:Model,nativeSparkforgedAmountPrepared:amount,SimulationSession,SimulationTimeline}=await compileSimulation("export*from'./browser-equipment-attack-effects';export*from'./native-sparkforged-damage';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const read=path=>readFileSync(new URL('../'+path,import.meta.url)),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const config=(hero='hou-yi',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:1,rank:1,spinTarget:'hero'});
function fixture(hero='hou-yi',kind='hero'){const s=new SimulationSession(config(hero,kind)),g=s.game,p=s.duel.player,t=s.duel.target;p.gold=t.gold=30000;return{s,g,p,t};}
function tick(g,ms=66){assert.equal(g.updateNativeLogic(ms),true);assert.equal(g.updateNativeActors(ms),true);}
function equip(f,unit=f.p){assert.equal(f.g.buyItem('1135',unit.id),true);tick(f.g,1);assert.deepEqual(f.g.equipmentSparkforgedState(unit.id).roots.registeredChildren,[911358]);}
function hit(f,damage=0,id=169000,slot=0,options){f.g.applyDamageAmount(f.p,f.t,damage,slot,undefined,id,0,options);}

test('Sparkforged projection authenticates all four source joins and original code windows',()=>{
  for(const proof of Object.values(P.proofs)){
    const bytes=read('public'+proof.url);assert.equal(sha(bytes),proof.sha256);const data=JSON.parse(bytes);
    for(const dep of data.dependencies??[])assert.equal(sha(read(dep.path)),dep.sha256,dep.path);
    for(const region of data.code??[]){const code=Buffer.from(region.bytesHex,'hex');assert.equal(code.length,region.length);assert.equal(sha(code),region.sha256);}
  }
  assert.deepEqual([P.itemId,P.flatBase,P.flatGrowth,P.levelCap,P.origin],[1135,400000,28572,15,1135]);
  assert.deepEqual(P.lifesteal,{hurt118:5000,hurt11C:5000});
  const catalog=JSON.parse(read('public/reference/native-equipment/profile.json'));
  assert.deepEqual(catalog.rows.filter(row=>row.matchesDefaultCategoryListAdmission).flatMap(row=>row.effects.nonzeroElements
    .filter(entry=>[1135,11359].includes(entry.value.wUniquePassiveGroup)).map(entry=>[row.id,entry.value.dwID,entry.value.wUniquePassiveGroup])),[[1135,911350,1135],[1135,911359,11359]]);
});

test('current source level matches all16 original type0 item-origin fallback amounts and differs from valid-slot controls',()=>{
  const proof=JSON.parse(read('public'+P.proofs.amount.url));let checked=0,different=0;
  for(const row of proof.growthFixtures){
    if(row.originatingSlot===1135){assert.equal(amount(row.sourceSoulLevel),row.selector10Baseline);checked++;}
    else if(row.originatingSlot<4&&amount(row.sourceSoulLevel)!==row.selector10Baseline)different++;
  }
  assert.equal(checked,16);assert.ok(different>0);assert.deepEqual([1,2,8,15,16].map(amount),[40,42,60,80,80]);
  for(const invalid of[0,-1,1.5,Infinity,2147483648])assert.throws(()=>amount(invalid),/Positive signed32/);
});

test('shared source-root lifecycle preserves immediate admission, duplicate ownership and deferred promotion',()=>{
  const model=new Model(true,P.roots,P.actionDurationMs);model.add('first');assert.deepEqual(model.registeredRoots(),[]);
  model.advanceActions(0);assert.deepEqual(model.registeredRoots(),[]);model.advanceActions(1);assert.deepEqual(model.inspect().registeredChildren,[911358]);
  const before=model.inspect().roots;model.add('second',66);assert.deepEqual(model.inspect().roots,before);model.remove('second',66);assert.deepEqual(model.inspect().roots,before);
  model.add('third');model.remove('first',66);assert.deepEqual(model.inspect().registeredChildren,[911358,911358]);model.flushStops();assert.deepEqual(model.inspect().registeredChildren,[911358]);
  model.remove('third');assert.equal(model.empty(),false);model.flushStops();assert.equal(model.empty(),true);
});

test('Game applies raw equipment stats, registers a positive-delta root and drains final sale',()=>{
  const f=fixture(),attack=f.p.attack,speed=f.p.itemAttackSpeedRaw,move=f.p.itemMoveSpeedBasisRaw;
  f.g.buyItem('1135');assert.equal(f.p.attack-attack,40);assert.equal(f.p.itemAttackSpeedRaw-speed,3500);assert.equal(f.p.itemMoveSpeedBasisRaw-move,750);
  assert.deepEqual(f.g.equipmentSparkforgedState().roots.registeredChildren,[]);tick(f.g,1);
  f.g.buyItem('1135',f.t.id);assert.deepEqual(f.g.equipmentSparkforgedState(f.t.id).roots.registeredChildren,[911358]);
  f.g.sellItem(0);assert.equal(f.g.equipmentSparkforgedState().roots.registeredChildren.length,1);tick(f.g,1);assert.equal(f.g.equipmentSparkforgedState().roots,null);
});

test('native represented target mask admits heroes/minions/jungle and rejects towers before requesting a child',()=>{
  for(const kind of['hero','minion','jungle','tower']){
    const f=fixture('hou-yi',kind);equip(f);f.t.magicArmor=0;const hp=f.t.hp;hit(f);
    assert.equal(f.g.equipmentSparkforgedState().pending,kind==='tower'?0:1,kind);tick(f.g,1);
    assert.equal(hp-f.t.hp,kind==='tower'?0:40,kind);assert.equal(f.g.equipmentSparkforgedState().filtered,kind==='tower'?1:0);
  }
});

test('basic, charged and companion categories trigger while skills, extra12, standalone16 and unknown inputs reject',()=>{
  const f=fixture();equip(f);f.t.magicArmor=0;
  for(const[id,slot]of[[166200,2],[169030,0],[169050,0],[142900,0],[166141,0],[142100,1],[169200,2],[0,0]])hit(f,0,id,slot);
  assert.equal(f.g.equipmentSparkforgedState().requested,0);
  for(const id of[169000,166100,169031])hit(f,0,id);assert.equal(f.g.equipmentSparkforgedState().pending,3);tick(f.g,1);
  assert.equal(f.g.equipmentSparkforgedState().requested,3);assert.equal(f.g.equipmentSparkforgedState().hpDamage,120);
});

test('all three real basic attacks deliver one flat child alongside the untriggered bounce counter',()=>{
  for(const hero of['arthur','angela','hou-yi']){
    const f=fixture(hero);equip(f);f.t.magicArmor=0;const packets=[],original=f.g.applyDamageAmount.bind(f.g);
    f.g.applyDamageAmount=(...args)=>{if(args[5]===911358)packets.push([args[2],args[5],args[6],args[7].suppressEquipmentProcs]);return original(...args);};
    f.s.command('duel-attack');f.s.advance(35);assert.deepEqual(packets,[[40,911358,1,true]],hero);
    assert.equal(f.g.equipmentSparkforgedState().requested,1);assert.equal(f.g.equipmentSparkforgedState().hpDamage,40);
    assert.deepEqual(f.g.equipmentSparkforgedState().roots.roots.map(root=>root.combineId),[911359]);
    assert.deepEqual(f.g.equipmentSparkforgedState().chain.roots.registeredChildren,[911356]);
    assert.equal(f.g.equipmentSparkforgedState().chain.mark.layers,1);
  }
});

test('queued flat damage binds current level at delivery, independently of the purchase or request level',()=>{
  const f=fixture();equip(f);f.t.magicArmor=0;hit(f);f.g.gainXp(f.p,f.p.xpNext-f.p.xp);const hp=f.t.hp;tick(f.g,1);
  assert.equal(hp-f.t.hp,42);assert.equal(f.g.equipmentSparkforgedState().latest.sourceLevel,2);
});

test('flat magical damage composes with live penetration and ignores physical Fortitude reduction',()=>{
  const f=fixture();equip(f);f.g.buyItem('1231');f.g.buyItem('1424');f.g.buyItem('1421',f.t.id);tick(f.g,1);f.t.magicArmor=600;
  const hp=f.t.hp;hit(f);tick(f.g,1);assert.equal(hp-f.t.hp,26);assert.equal(f.g.equipmentSparkforgedState().latest.postArmor,26);
});

test('equipment basic critical chance and physical lifesteal do not affect the magical child',()=>{
  const f=fixture();equip(f);f.g.buyItem('1113');f.g.buyItem('1114');f.t.magicArmor=0;f.p.hp=1000;
  hit(f);tick(f.g,1);assert.equal(f.p.hp,1000);assert.equal(f.g.renderState().criticalHits.rolls,0);assert.equal(f.g.equipmentSparkforgedState().hpDamage,40);
});

test('magical lifesteal uses the selected50% packet coefficient and current healing reduction',()=>{
  const f=fixture();equip(f);f.g.buyItem('1217');while(f.p.level<15)f.g.gainXp(f.p,f.p.xpNext-f.p.xp);f.t.magicArmor=0;f.p.hp=1000;
  assert.equal(f.g.equipmentRecoveryState().magicalRateRaw,800);hit(f);tick(f.g,1);assert.equal(f.p.hp,1003);
  assert.equal(f.g.renderState().magicalLifesteal.latest.coefficientRaw,5000);
  f.g.buyItem('11210',f.t.id);f.g.applyDamageAmount(f.t,f.p,0,0,undefined,166000,0);tick(f.g,1);
  f.p.hp=1000;hit(f);tick(f.g,1);assert.equal(f.p.hp,1001);
});

test('fully shielded parent still requests a child; a shielded child deals no HP damage or healing',()=>{
  const f=fixture();equip(f);f.t.magicArmor=0;const hp=f.t.hp;f.t.shield=100;hit(f,100);assert.equal(f.t.hp,hp);assert.equal(f.g.equipmentSparkforgedState().pending,1);
  tick(f.g,1);assert.equal(f.t.hp,hp-40);f.t.shield=100;hit(f);tick(f.g,1);assert.equal(f.t.shield,60);assert.equal(f.t.hp,hp-40);
  assert.equal(f.g.equipmentSparkforgedState().requested,2);assert.equal(f.g.equipmentSparkforgedState().hpDamage,40);
});

test('child suppression prevents both equipment extra chains and healing-reduction recursion',()=>{
  const f=fixture();equip(f);f.g.buyItem('1126');f.g.buyItem('11210');tick(f.g,1);f.g.buyItem('1236',f.t.id);f.t.armor=f.t.magicArmor=0;
  let calls=0;const original=f.g.applyEquipmentHealingProc.bind(f.g);f.g.applyEquipmentHealingProc=(...args)=>{calls++;return original(...args);};
  hit(f);tick(f.g,1);assert.equal(calls,1);assert.equal(f.g.equipmentDoomsdayState().requested,2);assert.equal(f.g.equipmentSparkforgedState().requested,1);
  hit(f,0,911358,0,{suppressEquipmentProcs:false});assert.equal(calls,2);assert.equal(f.g.equipmentDoomsdayState().pending,2);assert.equal(f.g.equipmentSparkforgedState().pending,1,'Counterfactual flag0 can recurse; no child-ID bypass');
});

test('queued children survive source sale/death and discard dead, immune or replaced target lives',()=>{
  const f=fixture();equip(f);f.t.magicArmor=0;hit(f);f.g.sellItem(0);f.p.dead=true;const hp=f.t.hp;tick(f.g,1);
  assert.equal(hp-f.t.hp,40);assert.equal(f.g.equipmentSparkforgedState().roots,null);
  for(const change of['dead','immune','life']){const x=fixture();equip(x);hit(x);if(change==='dead')x.t.dead=true;else if(change==='immune')x.t.immune=1;else x.g.jungleActorLives.set(x.t,2);tick(x.g,1);assert.equal(x.g.equipmentSparkforgedState().discarded,1,change);}
});

test('duplicate raw stats preserve one active proc and independent owners/pause retain their own queues',()=>{
  const f=fixture();equip(f);f.t.magicArmor=0;f.g.buyItem('1135');assert.equal(f.g.equipmentSparkforgedState().roots.roots.length,1);f.g.sellItem(0);tick(f.g,1);
  hit(f);f.g.paused=true;assert.equal(f.g.updateNativeLogic(66),false);assert.equal(f.g.equipmentSparkforgedState().pending,1);f.g.paused=false;tick(f.g,1);
  assert.equal(f.g.equipmentSparkforgedState().delivered,1);equip(f,f.t);f.s.command('duel-enemy-attack');f.s.advance(35);
  assert.equal(f.g.equipmentSparkforgedState(f.t.id).requested,1);assert.equal(f.g.equipmentSparkforgedState().requested,1);
});

test('pending and delivered real-hit state replays and rewinds through existing catalog commands',async()=>{
  const s=new SimulationSession(config());for(let i=0;i<3;i++)s.command('duel-fund-equipment');s.command('duel-buy-equipment',{itemId:'1135',owner:'player'});s.advance(1);s.command('duel-attack');
  let found=false;for(let i=0;i<40&&!found;i++){s.advance(1);found=s.game.equipmentSparkforgedState().pending===1;}assert.equal(found,true);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);s.advance(2);assert.equal(s.game.equipmentSparkforgedState().delivered,1);
  const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);
  const timeline=new SimulationTimeline(s),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};
  await timeline.seek(0,options);assert.deepEqual(timeline.session.game.equipmentSparkforgedState().roots.registeredChildren,[]);
  await timeline.seek(replay.frames,options);assert.deepEqual(timeline.session.toReplay(),replay);
});
