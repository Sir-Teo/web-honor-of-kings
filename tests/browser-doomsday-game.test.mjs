import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {BROWSER_DOOMSDAY_PROFILE as P} from '../src/browser-doomsday-profile.ts';
const {BrowserDoomsday:Model,nativeDoomsdayAmountPrepared:amount,nativeDoomsdayInheritedFadePrepared:fade,nativeDoomsdayPostShieldCapPrepared:cap,SimulationSession,SimulationTimeline}=await compileSimulation("export{BrowserDoomsday}from'./browser-doomsday';export*from'./native-doomsday-damage';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const config=(hero='hou-yi',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:1,rank:1,spinTarget:'hero'});
function fixture(hero='hou-yi',kind='hero'){const s=new SimulationSession(config(hero,kind)),g=s.game,p=s.duel.player,t=s.duel.target;p.gold=t.gold=30000;return{s,g,p,t};}
function tick(g,ms=66){assert.equal(g.updateNativeLogic(ms),true);assert.equal(g.updateNativeActors(ms),true);}
function equip(f,unit=f.p){assert.equal(f.g.buyItem('1126',unit.id),true);tick(f.g,1);assert.deepEqual(f.g.equipmentDoomsdayState(unit.id).roots.registeredChildren,[911261,911262]);}
function bonus(f){f.g.buyItem('1236',f.t.id);f.t.armor=0;assert.equal(f.g.doomsdayExtraMaxHealth(f.t),600);}
function hit(f,damage=0,id=169000,slot=0,options){f.g.applyDamageAmount(f.p,f.t,damage,slot,undefined,id,0,options);}
test('Doomsday projection authenticates seven proof chains, complete programs and source packet limits',()=>{
 for(const proof of Object.values(P.proofs)){
  const bytes=read('public'+proof.url);assert.equal(sha(bytes),proof.sha256);const p=JSON.parse(bytes);
  for(const dep of [...(p.dependencies??[]),...(p.harnessInputs??[])])if(dep.path||dep.url)assert.equal(sha(read(dep.path??('public'+dep.url))),dep.sha256,dep.path??dep.url);
  for(const region of p.code??[])if(region.bytesHex){const b=Buffer.from(region.bytesHex,'hex');assert.equal(b.length,region.length);assert.equal(sha(b),region.sha256);}
 }
 const p=JSON.parse(read('public'+P.proofs.program.url));assert.equal(p.rows.length,4);assert.equal(p.programs.length,2);for(const r of p.rows)assert.equal(sha(Buffer.from(r.rowBytesHex,'hex')),r.rowSha256);for(const r of p.programs)assert.equal(sha(Buffer.from(r.bytesHex,'hex')),r.sha256);
 assert.deepEqual([P.itemId,P.extraHpPercent,P.flatBase,P.flatGrowth,P.levelCap,P.monsterDamageCap],[1126,7,800000,57143,15,80]);
});
test('selected damage helpers match original bonus-HP and all15 ordinary source-growth fixtures',()=>{
 const p=JSON.parse(read('public'+P.proofs.amount.url));let hp=0,levels=0;
 for(const f of p.amountFixtures)if(f.selector===11&&f.flat===7){assert.equal(amount(911261,1,(f.targetProperty5Total-f.targetProperty5Base)|0),f.amount);hp++;}
 for(const f of p.growthFixtures)if(f.overlay===1){assert.equal(amount(911262,f.sourceSoulLevel,0),f.selector10Baseline);levels++;}
 assert.equal(hp,10);assert.equal(levels,15);assert.equal(amount(911262,15,99999),160);assert.throws(()=>amount(911262,0,0),/Positive/);
});
test('early inherited factor and post-shield cap match all42+18 original boundary fixtures',()=>{
 const f=JSON.parse(read('public'+P.proofs['proc-fade'].url));for(const r of f.foldFixtures)assert.equal(fade(r.input.childIncomingAmount,r.input.parentRate),r.nativeResult);
 const p=JSON.parse(read('public'+P.proofs.packets.url));for(const r of p.capFixtures)assert.equal(cap(r.amount,r.targetKind,r.hurt150,r.skipBit7),r.result);
 assert.equal(fade(214748,10000),214748);assert.ok(fade(214749,10000)<0);assert.equal(cap(150,1,80),80);assert.equal(cap(150,0,80),150);
});
test('first root enters immediately only with positive full delta; second waits a positive Action pass',()=>{
 const zero=new Model(true);zero.add('one');assert.deepEqual(zero.registeredRoots(),[]);zero.advanceActions(0);assert.deepEqual(zero.registeredRoots(),[]);zero.advanceActions(1);assert.deepEqual(zero.registeredRoots().map(r=>r.childId),[911261,911262]);
 const m=new Model(true);m.add('one',66);assert.deepEqual(m.registeredRoots().map(r=>r.childId),[911261]);m.advanceActions(0);assert.equal(m.registeredRoots().length,1);m.advanceActions(1);assert.deepEqual(m.registeredRoots().map(r=>r.childId),[911261,911262]);assert.throws(()=>new Model(false),/admission/);
});
test('duplicates preserve contexts and deferred removal preserves registration order through promotion',()=>{
 const m=new Model(true);m.add('one');m.advanceActions(1);const before=m.inspect().roots;m.add('two',66);assert.deepEqual(m.inspect().roots,before);m.remove('two',66);assert.deepEqual(m.inspect().roots,before);
 m.add('three');m.remove('one',66);assert.deepEqual(m.inspect().registeredChildren,[911261,911262,911261]);m.flushStops();assert.deepEqual(m.inspect().registeredChildren,[911261]);m.advanceActions(1);assert.deepEqual(m.inspect().registeredChildren,[911261,911262]);m.remove('three');assert.equal(m.empty(),false);m.flushStops();assert.equal(m.empty(),true);
});
test('Game exposes raw stats at purchase, full-delta immediate root and clean deferred final removal',()=>{
 const f=fixture(),hp=f.p.maxHp,attack=f.p.attack;f.g.buyItem('1126');assert.equal(f.p.maxHp-hp,500);assert.equal(f.p.attack-attack,40);assert.equal(f.g.equipmentRecoveryState().physicalRateRaw,2000);assert.deepEqual(f.g.equipmentDoomsdayState().roots.registeredChildren,[]);tick(f.g,1);
 f.g.buyItem('1126',f.t.id);assert.deepEqual(f.g.equipmentDoomsdayState(f.t.id).roots.registeredChildren,[911261]);f.g.sellItem(0);assert.equal(f.g.equipmentDoomsdayState().roots.registeredChildren.length,2);tick(f.g,1);assert.equal(f.g.equipmentDoomsdayState().roots,null);assert.equal(f.g.equipmentDoomsday.has(f.p),false);
});
test('basic caller queues two children before shields, including supplied zero incoming damage',()=>{
 const f=fixture();equip(f);bonus(f);f.t.shield=1000;hit(f,100);assert.equal(f.g.equipmentDoomsdayState().pending,2);assert.equal(f.t.shield,900);const hp=f.t.hp;tick(f.g,1);assert.equal(f.t.hp,hp);assert.equal(f.t.shield,778);assert.equal(f.g.equipmentDoomsdayState().delivered,2);assert.equal(f.g.equipmentDoomsdayState().requested,2);
 hit(f,0);assert.equal(f.g.equipmentDoomsdayState().pending,2);tick(f.g,1);assert.equal(f.g.equipmentDoomsdayState().requested,4,'spawned damage does not recurse');
});
test('delayed amounts use bonus maximum HP and current source soul level, independently of current target HP',()=>{
 const f=fixture();equip(f);bonus(f);f.t.hp=1000;hit(f);f.g.gainXp(f.p,f.p.xpNext-f.p.xp);const hp=f.t.hp;tick(f.g,1);assert.equal(hp-f.t.hp,42+85);assert.equal(f.g.equipmentDoomsdayState().latest.sourceLevel,2);
 f.g.gainXp(f.t,f.t.xpNext-f.t.xp);assert.equal(f.g.doomsdayExtraMaxHealth(f.t),600);f.t.armor=0;const next=f.t.hp;hit(f);tick(f.g,1);assert.equal(next-f.t.hp,127);
});
test('the kind1 cap runs after shield consumption and queue order remains observable',()=>{
 for(const reverse of [false,true]){
  const f=fixture('hou-yi','minion');equip(f);f.t.armor=0;f.t.shield=200;f.g.doomsdayExtraMaxHealth=()=>5000;hit(f);if(reverse)f.g.doomsdayChildren.reverse();const hp=f.t.hp;tick(f.g,1);assert.equal(f.t.shield,0);assert.equal(hp-f.t.hp,reverse?80:160);
 }
});
test('source categories admit companions but exclude skill roots, standalone marks and extra12',()=>{
 const f=fixture();equip(f);
 for(const [id,slot]of [[166200,2],[169030,0],[169050,0],[142900,0],[166141,0],[0,0]])hit(f,0,id,slot);assert.equal(f.g.equipmentDoomsdayState().requested,0);
 hit(f,0,169031,0);assert.equal(f.g.equipmentDoomsdayState().requested,2);tick(f.g,1);assert.equal(f.g.equipmentDoomsdayState().requested,2);
 hit(f,0,911261,0,{suppressEquipmentProcs:true});assert.equal(f.g.equipmentDoomsdayState().pending,0);hit(f,0,911261,0,{suppressEquipmentProcs:false});assert.equal(f.g.equipmentDoomsdayState().pending,2,'counterfactual flag0 proves no child-ID bypass');
});
test('children also suppress healing-reduction equipment triggers while preserving the parent effect',()=>{
 const f=fixture();equip(f);bonus(f);f.g.buyItem('11210');let calls=0;const original=f.g.applyEquipmentHealingProc.bind(f.g);f.g.applyEquipmentHealingProc=(...args)=>{calls++;return original(...args);};hit(f,100);tick(f.g,1);assert.equal(calls,1);assert.equal(f.g.equipmentHealingState(f.t.id).effects.length,1);assert.equal(f.g.equipmentDoomsdayState().requested,2);
});
test('ordinary extras have no equipment critical or leech and compose with live target Fortitude',()=>{
 const f=fixture();equip(f);bonus(f);f.g.buyItem('1113');f.g.buyItem('1421',f.t.id);f.t.armor=0;f.p.hp=1000;
 const hp=f.t.hp,leech=f.g.captureOrdinaryLifesteal(f.p);f.g.applyDamageAmount(f.p,f.t,100,0,leech,169000,0);assert.equal(f.p.hp,1020);tick(f.g,1);assert.equal(f.p.hp,1020);assert.equal(hp-f.t.hp,94+39+75);assert.equal(f.g.renderState().criticalHits.rolls,0);assert.equal(f.g.equipmentDoomsdayState().hpDamage,114);
});
test('all three real basic attacks deliver two independent physical extras through the paired Game clock',()=>{
 for(const hero of ['arthur','angela','hou-yi']){const f=fixture(hero);equip(f);bonus(f);f.p.hp=1000;const hurts=[],original=f.g.applyDamageAmount.bind(f.g);f.g.applyDamageAmount=(...args)=>{hurts.push({amount:args[2],id:args[5],type:args[6],flags:args[7]});return original(...args);};f.s.command('duel-attack');f.s.advance(35);
  const extras=hurts.filter(h=>[911261,911262].includes(h.id));assert.deepEqual(extras.map(h=>[h.id,h.amount,h.type,h.flags.suppressEquipmentProcs]),[[911261,42,0,true],[911262,80,0,true]],hero);assert.equal(f.g.equipmentDoomsdayState().requested,2);assert.equal(f.g.equipmentDoomsdayState().hpDamage,122);assert.ok(f.p.hp>1000);
 }
});
test('queued children survive source sale and death; dead or changed target lives discard them',()=>{
 const f=fixture();equip(f);bonus(f);hit(f);f.g.sellItem(0);f.p.dead=true;const hp=f.t.hp;tick(f.g,1);assert.equal(hp-f.t.hp,122);assert.equal(f.g.equipmentDoomsdayState().roots,null);assert.equal(f.g.equipmentDoomsdayState().pending,0);
 for(const changeLife of [false,true]){const x=fixture();equip(x);hit(x);if(changeLife)x.g.jungleActorLives.set(x.t,2);else x.t.dead=true;tick(x.g,1);assert.equal(x.g.equipmentDoomsdayState().discarded,2);assert.equal(x.g.equipmentDoomsdayState().delivered,0);}
});
test('structures filter both children and ordinary NPCs take the uncapped flat160 at source level15',()=>{
 const tower=fixture('hou-yi','tower');equip(tower);hit(tower);tick(tower.g,1);assert.equal(tower.g.equipmentDoomsdayState().filtered,2);assert.equal(tower.g.equipmentDoomsdayState().delivered,0);
 const f=fixture('hou-yi','jungle');equip(f);while(f.p.level<15)f.g.gainXp(f.p,f.p.xpNext-f.p.xp);f.t.armor=0;const hp=f.t.hp;hit(f);tick(f.g,1);assert.equal(hp-f.t.hp,160);assert.equal(f.g.equipmentDoomsdayState().latest.raw,160);
});
test('pause freezes queued children and real two-owner counters remain independent',()=>{
 const f=fixture();equip(f);bonus(f);hit(f);f.g.paused=true;assert.equal(f.g.updateNativeLogic(66),false);assert.equal(f.g.equipmentDoomsdayState().pending,2);f.g.paused=false;tick(f.g,1);f.g.buyItem('1126',f.t.id);tick(f.g,1);f.s.command('duel-enemy-attack');f.s.advance(30);assert.equal(f.g.equipmentDoomsdayState(f.t.id).requested,2);assert.equal(f.g.equipmentDoomsdayState().requested,2);
});
test('a replay saved with pending real-hit children reproduces both pending and delivered state on rewind',async()=>{
 const s=new SimulationSession(config());for(let i=0;i<3;i++)s.command('duel-fund-equipment');s.command('duel-buy-equipment',{itemId:'1126',owner:'player'});s.advance(1);s.command('duel-attack');let found=false;for(let i=0;i<40&&!found;i++){s.advance(1);found=s.game.equipmentDoomsdayState().pending===2;}assert.equal(found,true);
 const pending=s.toReplay();assert.equal(SimulationSession.fromReplay(pending).matched,true);s.advance(2);assert.equal(s.game.equipmentDoomsdayState().delivered,2);const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);
 const timeline=new SimulationTimeline(s),opts={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};await timeline.seek(0,opts);assert.deepEqual(timeline.session.game.equipmentDoomsdayState().roots.registeredChildren,[]);await timeline.seek(replay.frames,opts);assert.deepEqual(timeline.session.toReplay(),replay);
});
