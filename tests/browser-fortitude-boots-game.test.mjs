import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {BROWSER_FORTITUDE_BOOTS_PROFILE as P} from '../src/browser-fortitude-boots-profile.ts';
const {BrowserFortitudeBoots:Model,nativeFortitudePhysicalDamagePrepared:reduce,SimulationSession,SimulationTimeline}=await compileSimulation("export{BrowserFortitudeBoots}from'./browser-fortitude-boots';export{nativeFortitudePhysicalDamagePrepared}from'./native-fortitude-damage';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const admission={actualRecipient119ContextAndLiteralPhysicalAnySlot:true,neutral118AndOtherHurtListeners:true};
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const config=(hero='hou-yi',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:1,rank:1,spinTarget:'hero'});
function fixture(hero='hou-yi'){const s=new SimulationSession(config(hero)),g=s.game,p=s.duel.player,t=s.duel.target;p.gold=t.gold=30000;return{s,g,p,t};}
function tick(g,ms=66){assert.equal(g.updateNativeLogic(ms),true);assert.equal(g.updateNativeActors(ms),true);}
function equip(f,unit=f.t){assert.equal(f.g.buyItem('1421',unit.id),true);tick(f.g,1);assert.equal(f.g.equipmentFortitudeState(unit.id).rate,600);}
test('Fortitude runtime retains five native proof identities and all fifteen integer soul-level rates',()=>{
 for(const proof of Object.values(P.proofs)){
  const bytes=read('public'+proof.url);assert.equal(sha(bytes),proof.sha256);const source=JSON.parse(bytes);
  for(const dependency of source.dependencies??[])assert.equal(sha(read(dependency.path)),dependency.sha256,dependency.path);
  for(const region of source.code??[]){const raw=Buffer.from(region.bytesHex,'hex');assert.equal(raw.length,region.length);assert.equal(sha(raw),region.sha256);}
 }
 assert.deepEqual(P.rates,[600,642,685,728,771,814,857,900,942,985,1028,1071,1114,1157,1200]);
 const producer=JSON.parse(read('public'+P.proofs['adg-producer'].url));assert.deepEqual(P.rates,producer.expectedLevel1Through15);
 const writer=JSON.parse(read('public'+P.proofs['adg-writer'].url));assert.deepEqual(writer.program.header.tracks[1].events[0].properties.map(p=>p.propertyIndex),[1,3,6,7]);
 const factory=JSON.parse(read('public'+P.proofs.factory.url));assert.equal(factory.conclusion.typedFactoryCanAdmit119FromThisSnapshot,false);
});
test('selected physical/no-slot specialization matches native integer, guard, type and context fixtures',()=>{
 const proof=JSON.parse(read('public'+P.proofs.consumer.url));let count=0;
 for(const {input,result}of proof.fixtures){
  if(input.amplificationContexts.length||input.reductionContexts.some(c=>c.slotMask||c.damageType!==undefined))continue;
  let amount=input.amount;
  for(const c of input.reductionContexts){const rate=((c.baseOverride??600)+(c.growthOverride??0)*((c.level??1)-1))*(c.overlay??1);amount=reduce(amount,input.damageType,rate,admission);}
  assert.equal(amount,result);count++;
 }
 assert.equal(count,33);assert.throws(()=>reduce(1.5,0,600,admission),/signed32/);
 assert.throws(()=>reduce(1,0,600,{...admission,neutral118AndOtherHurtListeners:false}),/Prepared/);
});
test('entry needs positive Action time and resolves current level with immediate full-delta startup',()=>{
 const m=new Model(true);m.add('one',0,15);assert.equal(m.rate(),0);m.advanceActions(0);assert.equal(m.rate(),0);m.advanceActions(66);assert.equal(m.rate(),1200);assert.equal(m.inspect().main.currentMs,66);
 const immediate=new Model(true);immediate.add('one',0,14,66);assert.equal(immediate.rate(),1157);assert.equal(immediate.inspect().main.currentMs,66);assert.equal(immediate.inspect().graphs[0].currentMs,66);
 assert.throws(()=>new Model(false),/admission/);assert.throws(()=>m.add('bad',-1,1),/sequence/);
});
test('duplicates preserve active contexts, inactive removal is inert, active removal promotes unsigned priority',()=>{
 const m=new Model(true);m.add('first',0,3,1);const before=m.inspect();m.add('low',1,3,66);m.add('high',0xffffffff,3,66);assert.deepEqual(m.inspect().main,before.main);assert.deepEqual(m.inspect().graphs,before.graphs);
 m.remove('low',66);assert.deepEqual(m.inspect().main,before.main);m.remove('first',66);assert.equal(m.inspect().main.sourceKey,'high');assert.equal(m.rate(),685);assert.equal(m.inspect().graphs.length,2);m.flushStops();assert.equal(m.inspect().graphs.length,1);
 m.remove('high');assert.equal(m.rate(),0,'immediate main Stop');assert.equal(m.empty(),false,'graph Leave deferred');m.flushStops();assert.equal(m.empty(),true);
});
test('real level changes reapply main without restarting graph and same-level requests preserve its clock',()=>{
 const m=new Model(true);m.add('one',0,1,1);m.advanceActions(1000);m.levelChanged(2,66);assert.equal(m.rate(),642);assert.equal(m.inspect().main.currentMs,66);assert.equal(m.inspect().graphs[0].currentMs,1001);
 const before=m.inspect();m.levelChanged(2,66);assert.deepEqual(m.inspect(),before);
 m.levelChanged(15,0);assert.equal(m.rate(),0);m.advanceActions(1);assert.equal(m.rate(),1200);assert.throws(()=>m.levelChanged(16),/level/);
});
test('graph unregister retains an already-built map but prevents subsequent level updates',()=>{
 const m=new Model(true);m.add('one',0,1,1);m.advanceActions(P.actionDurationMs-101);m.levelChanged(10,1);m.advanceActions(101);m.flushStops();assert.equal(m.inspect().graphs.length,0);assert.equal(m.rate(),985);
 m.levelChanged(15,1);assert.equal(m.rate(),985);m.advanceActions(P.actionDurationMs);assert.equal(m.rate(),0);assert.equal(m.inspect().main,null);
});
test('Game pause/first frame and sale honor main immediate Stop versus graph deferred Leave',()=>{
 const f=fixture();f.g.paused=true;f.g.buyItem('1421',f.t.id);assert.equal(f.g.equipmentFortitudeState(f.t.id).rate,0);assert.equal(f.g.updateNativeLogic(66),false);f.g.paused=false;tick(f.g);assert.equal(f.g.equipmentFortitudeState(f.t.id).rate,600);
 f.g.sellItem(0,f.t.id);assert.equal(f.g.equipmentFortitudeState(f.t.id).rate,0);tick(f.g);assert.equal(f.g.equipmentFortitudeState(f.t.id),undefined);assert.equal(f.g.equipmentFortitudeBoots.size,0);
});
test('shield consumption and leech basis precede119, while full absorption makes no leech request',()=>{
 const f=fixture();equip(f);f.t.shield=40;const calls=[];f.g.applyOrdinaryLifesteal=(source,target,amount)=>calls.push(amount);
 const before=f.t.hp;f.g.applyDamageAmount(f.p,f.t,100,0,{},169000,0);assert.equal(f.t.shield,0);assert.deepEqual(calls,[60]);assert.equal(before-f.t.hp,56);
 f.t.shield=100;f.g.applyDamageAmount(f.p,f.t,100,0,{},169000,0);assert.deepEqual(calls,[60]);assert.equal(before-f.t.hp,56);
});
test('physical basic/skill slots share reduction; magical and true packets bypass it',()=>{
 const f=fixture();equip(f);
 for(const slot of [0,1,2,3]){const before=f.t.hp;f.g.applyDamageAmount(f.p,f.t,100,slot,undefined,0,0);assert.equal(before-f.t.hp,94);}
 for(const type of [1,2]){const before=f.t.hp;f.g.applyDamageAmount(f.p,f.t,100,3,undefined,0,type);assert.equal(before-f.t.hp,100);}
 const before=f.t.hp;f.g.applyDamageAmount(f.p,f.t,100.9,0,undefined,0,0);assert.equal(before-f.t.hp,94);
 const magic=f.t.hp;f.g.applyDamageAmount(f.p,f.t,100.9,0,undefined,0,1);assert.ok(Math.abs(magic-f.t.hp-100.9)<1e-9);
});
test('generic hurt forwards actual damage type independently of originating slot',()=>{
 const f=fixture();equip(f);const calls=[];f.g.applyDamageAmount=(...args)=>calls.push(args);
 for(const type of [0,1,2])f.g.dealDamage(f.p,f.t,100,false,type,undefined,0,3);
 assert.deepEqual(calls.map(args=>args[6]),[0,1,2]);
});
test('real XP updates cached recipient rate through all fifteen levels and cap refresh is inert',()=>{
 const f=fixture();equip(f);for(let level=2;level<=15;level++){f.g.gainXp(f.t,f.t.xpNext-f.t.xp);assert.equal(f.t.level,level);assert.equal(f.g.equipmentFortitudeState(f.t.id).rate,P.rates[level-1]);}
 const before=f.g.equipmentFortitudeState(f.t.id);f.g.gainXp(f.t,0);assert.deepEqual(f.g.equipmentFortitudeState(f.t.id),before);
});
test('recipient damage reads live boots and source inventory does not reduce outgoing damage',()=>{
 const f=fixture();tick(f.g,66);const hit=()=>{const before=f.t.hp;f.g.applyDamageAmount(f.p,f.t,100);return before-f.t.hp;};assert.equal(hit(),100);
 f.g.buyItem('1421',f.t.id);assert.equal(hit(),94);f.g.sellItem(0,f.t.id);assert.equal(hit(),100);
 f.g.buyItem('1421',f.p.id);assert.equal(hit(),100,'source boots do not reduce outgoing damage');
});
test('Fortitude coexists with raw defenses, Arcane penetration and Resistance control',()=>{
 const f=fixture();const armor=f.t.armor,magic=f.t.magicArmor;equip(f);assert.equal(f.t.armor-armor,100);assert.equal(f.t.magicArmor-magic,50);
 f.g.buyItem('1422',f.t.id);f.g.buyItem('1424',f.t.id);tick(f.g,1);assert.equal(f.g.equipmentResistanceState(f.t.id).controlReduction17,2500);assert.equal(f.g.equipmentArcaneBootsState(f.t.id).flat8,60);assert.equal(f.g.equipmentFortitudeState(f.t.id).rate,600);
 f.t.dead=true;tick(f.g);assert.equal(f.g.equipmentFortitudeState(f.t.id).rate,600,'established browser inventory policy persists through death');
});
test('catalog purchase, real attacks, level changes, both owners and sale replay/rewind exactly',async()=>{
 const s=new SimulationSession(config());s.command('duel-fund-equipment');s.command('duel-buy-equipment',{itemId:'1421',owner:'opponent'});s.advance(1);s.command('duel-attack');s.advance(30);s.command('duel-level-opponent');
 s.command('duel-buy-equipment',{itemId:'1421',owner:'player'});s.advance(1);s.command('duel-sell-equipment',{itemId:'1421',owner:'opponent'});s.advance(1);
 const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);const timeline=new SimulationTimeline(s),opts={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};await timeline.seek(0,opts);assert.equal(timeline.session.game.equipmentFortitudeState(s.duel.target.id).rate,0);await timeline.seek(replay.frames,opts);assert.deepEqual(timeline.session.toReplay(),replay);
});

test('real Arthur spin, Angela fireball and Hou Yi arrow deliver their actual physical/magical types',()=>{
 for(const hero of ['arthur','angela','hou-yi']){
  const f=fixture(hero);equip(f);const received=[],original=f.g.applyDamageAmount.bind(f.g);
  f.g.applyDamageAmount=(source,target,amount,slot,snapshot,combine,type=0)=>{
   const before=target.hp;original(source,target,amount,slot,snapshot,combine,type);
   if(target===f.t&&amount>0){const expected=type===0?reduce(Math.trunc(amount),0,600,admission):amount;assert.ok(Math.abs(before-target.hp-expected)<1e-8,hero+' actual hurt '+combine);received.push({type,combine});}
  };
  f.s.command(hero==='arthur'?'duel-s2':hero==='angela'?'duel-s1':'duel-attack');f.s.advance(60);
  assert.ok(received.length,hero+' must reach the real receiver');assert.ok(received.some(h=>h.type===(hero==='angela'?1:0)));
 }
});

test('real tower projectile and deferred primary hurt apply Fortitude after the actual armor stage',()=>{
 const s=new SimulationSession(config('arthur','tower')),g=s.game,p=s.duel.player,tower=s.duel.target;p.gold=30000;
 assert.equal(g.buyItem('1421'),true);tick(g,1);p.armor=0;tower.attack=333;const before=p.hp;g.basicAttack(tower,p);
 for(let i=0;i<50;i++)g.updateProjectiles(.033,33);
 assert.equal(g.renderState().structures.appliedPrimaryHurts,1);assert.equal(before-p.hp,313);
});
