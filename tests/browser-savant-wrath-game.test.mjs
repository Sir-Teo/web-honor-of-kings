import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {BROWSER_SAVANT_WRATH_PROFILE as P} from '../src/browser-savant-wrath-profile.ts';
const {BrowserSavantWrath:Model,nativeSavantMagicalAttackPrepared:power,nativeAngelaS1Baseline,SimulationSession,SimulationTimeline}=await compileSimulation("export{BrowserSavantWrath}from'./browser-savant-wrath';export*from'./native-savant-power';export{nativeAngelaS1Baseline}from'./native-angela-damage';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const config=(hero='angela')=>({scenario:'hero-duel',hero,duelTarget:'hero',seed:1,rank:1,spinTarget:'hero'});
function fixture(hero='angela'){const s=new SimulationSession(config(hero)),g=s.game,p=s.duel.player,t=s.duel.target;p.gold=t.gold=30000;return{s,g,p,t};}
function tick(g,ms=66){assert.equal(g.updateNativeLogic(ms),true);assert.equal(g.updateNativeActors(ms),true);}
function equip(f,unit=f.p){assert.equal(f.g.buyItem('1232',unit.id),true);tick(f.g,1);assert.equal(unit.power,273);}
test('Savant projection retains source62 final-ratio semantics and exact unconditional program',()=>{
 for(const proof of Object.values(P.proofs)){
  const bytes=read('public'+proof.url);assert.equal(sha(bytes),proof.sha256);const source=JSON.parse(bytes);
  for(const dep of [...(source.dependencies??[]),...(source.harnessInputs??[])])assert.equal(sha(read(dep.path)),dep.sha256,dep.path);
  for(const region of [...(source.code??[]),...(source.getterCode??[])])if(region.bytesHex){const b=Buffer.from(region.bytesHex,'hex');assert.equal(b.length,region.length);assert.equal(sha(b),region.sha256);}
 }
 const p=JSON.parse(read('public'+P.proofs.program.url));assert.deepEqual(p.item.effects.map(e=>[e.dwID,e.wUniquePassiveGroup]),[[912320,1232]]);assert.deepEqual(p.selectedRow.parameters,[1,0,0,3000,...Array(15).fill(0)]);assert.deepEqual(p.selectedRow.program.tracks.map(t=>t.eventClass),['AGE::TriggerParticle','AGE::SkillFuncDuration']);assert.equal(sha(Buffer.from(p.selectedRow.program.bytesHex,'hex')),p.selectedRow.program.sha256);assert.equal(P.amount,3000);assert.equal(P.upper6c,0);
});
test('prepared Property2 matches all33 admitted native getter fixtures including signed64 and both clamp sites',()=>{
 const p=JSON.parse(read('public'+P.proofs.stats.url));let checked=0;
 for(const f of p.fixtures){const x=f.input;if(x.growth4c||x.flat58||x.percent64||x.postFlat5c||x.extraRatio60!==10000)continue;
  assert.equal(power({baseRaw:x.base48,extra54:x.extra54,finalRatio68:x.finalRatio68,upper6c:x.upper6c},true),f.result);checked++;
 }
 assert.equal(checked,33);assert.equal(p.initializerFixtures.length,3);assert.equal(p.property2CapRows.length,0);assert.throws(()=>power({baseRaw:0,extra54:210.5,finalRatio68:3000,upper6c:0},true),/signed32/);
});
test('deferred entry and Leave retain one active effect through duplicates and promotion',()=>{
 const m=new Model(true);m.add('one');assert.equal(m.advanceActions(0),false);assert.equal(m.finalRatio68(),0);assert.equal(m.advanceActions(1),true);assert.equal(m.finalRatio68(),3000);const before=m.inspect().effects;
 m.add('two');assert.deepEqual(m.inspect().effects,before);m.remove('two');assert.deepEqual(m.inspect().effects,before);m.add('three');m.remove('one');assert.equal(m.finalRatio68(),3000);assert.equal(m.flushStops(),true);assert.equal(m.finalRatio68(),0);m.advanceActions(1);assert.equal(m.finalRatio68(),3000);m.remove('three');assert.equal(m.empty(),false);m.flushStops();assert.equal(m.empty(),true);assert.equal(m.finalRatio68(),0);assert.throws(()=>new Model(false),/Ordinary/);
});
test('finite duration retains its inclusive endpoint and removes ratio only when queued Leave drains',()=>{
 const m=new Model(true);m.add('one');m.advanceActions(P.actionDurationMs);assert.equal(m.finalRatio68(),3000);m.advanceActions(1);assert.equal(m.finalRatio68(),3000);m.flushStops();assert.equal(m.finalRatio68(),0);m.advanceActions(1);assert.equal(m.finalRatio68(),0,'active item does not invent reentry');assert.throws(()=>m.advanceActions(-1),/delta/);
});
test('all three heroes receive raw210 before Action and effective273 after entry',()=>{
 for(const hero of ['arthur','angela','hou-yi']){const f=fixture(hero);assert.equal(f.g.buyItem('1232'),true);assert.equal(f.p.power,210);assert.equal(f.g.equipmentSavantState().finalRatio68,0);tick(f.g,1);assert.equal(f.p.power,273);assert.equal(f.g.equipmentSavantState().extra54,210);}
});
test('first Savant recipe removes each component before publishing its resulting raw power',()=>{
 const f=fixture();f.g.buyItem('1221');f.g.buyItem('1221');assert.equal(f.p.power,240);const transitions=[],original=f.g.publishSavantPower.bind(f.g);f.g.publishSavantPower=(u,state)=>{original(u,state);transitions.push({extra54:state.extra54,power:u.power});};
 assert.equal(f.g.buyItem('1232'),true);assert.deepEqual(f.p.inventory,['1232']);assert.deepEqual(transitions,[{extra54:120,power:120},{extra54:0,power:0},{extra54:210,power:210}]);tick(f.g,1);assert.equal(f.p.power,273);
});
test('duplicate raw AP stacks while inactive sale preserves one ratio and active sale promotes without compounding',()=>{
 const f=fixture();equip(f);f.g.buyItem('1232');assert.equal(f.p.power,546);assert.equal(f.g.equipmentSavantState().finalRatio68,3000);const before=f.g.equipmentSavantState().effects;f.g.sellItem(1);assert.equal(f.p.power,273);assert.deepEqual(f.g.equipmentSavantState().effects,before);
 f.g.buyItem('1232');f.g.sellItem(0);assert.equal(f.p.power,273);tick(f.g,1);assert.equal(f.p.power,273);assert.equal(f.g.equipmentSavantState().effects.length,1);assert.equal(f.g.equipmentSavantState().finalRatio68,3000);
});
test('cross-item updates recompute from raw AP without accumulating rounding drift',()=>{
 const f=fixture();equip(f);for(let i=0;i<6;i++){f.g.buyItem('1211');assert.equal(f.p.power,318);assert.equal(f.g.equipmentSavantState().extra54,245);f.g.sellItem(1);assert.equal(f.p.power,273);}
 f.g.buyItem('1221');assert.equal(f.p.power,429);f.g.sellItem(1);assert.equal(f.p.power,273);assert.equal(f.g.equipmentSavantState().baseRaw,0);
});
test('final sale changes raw power first and retains the entered multiplier until the shared stop drain',()=>{
 const f=fixture();equip(f);f.g.buyItem('1221');f.g.sellItem(0);assert.equal(f.p.power,156);assert.equal(f.g.equipmentSavantState().extra54,120);tick(f.g,1);assert.equal(f.p.power,120);assert.equal(f.g.equipmentSavantState(),undefined);assert.equal(f.g.equipmentSavantWrath.size,0);f.g.buyItem('1211');assert.equal(f.p.power,155);
});
test('stable Action updates do not recalculate cached power and real level changes preserve zero-growth AP',()=>{
 const f=fixture();equip(f);let calls=0;const original=f.g.publishSavantPower.bind(f.g);f.g.publishSavantPower=(...args)=>{calls++;return original(...args);};for(let i=0;i<20;i++)tick(f.g);assert.equal(calls,0);f.g.gainXp(f.p,f.p.xpNext-f.p.xp);assert.equal(f.p.power,273);assert.equal(calls,0);f.g.buyItem('1211');assert.equal(calls,1);
});
test('real Angela S1 and independent passive sample the effective cached power',()=>{
 const f=fixture();equip(f);f.t.magicArmor=0;const hurts=[],original=f.g.applyDamageAmount.bind(f.g);f.g.applyDamageAmount=(source,target,amount,slot,snapshot,combine,type)=>{hurts.push({amount,combine,type});return original(source,target,amount,slot,snapshot,combine,type);};
 f.s.command('duel-s1');f.s.advance(35);const direct=hurts.find(h=>h.combine===142100);assert.ok(direct);assert.equal(direct.amount,nativeAngelaS1Baseline(1,273));assert.equal(direct.type,1);assert.ok(hurts.some(h=>h.combine===142900));
});
test('real Angela shield samples boosted AP once and later item removal leaves the existing shield snapshot',()=>{
 const f=fixture();equip(f);f.g.castSkill(2);for(let i=0;i<5&&!f.g.angelaRSelfEffects.has(f.p);i++)tick(f.g);const effect=f.g.angelaRSelfEffects.get(f.p);assert.ok(effect);assert.equal(effect.inspect().effectiveApSnapshot,273);const shield=f.p.shield;f.g.sellItem(0);tick(f.g);assert.equal(f.p.power,0);assert.equal(effect.inspect().effectiveApSnapshot,273);assert.equal(f.p.shield,shield);
});
test('Hou Yi strengthened companion arrows retain their boosted magical snapshot through sale',()=>{
 const f=fixture('hou-yi');equip(f);f.g.preparedHeroAttackSpeedRaw=()=>0;for(let i=0;i<3;i++)f.g.applyHouYiPassiveHit(f.p,'ordinary-main',16);f.g.basicAttack(f.p,f.t);f.g.updateProjectiles(.201,201);assert.equal(f.g.houYiStrengthenedFanouts[0].magicSnapshot,273);f.g.sellItem(0);tick(f.g,1);assert.equal(f.p.power,0);const shots=[...f.g.projectiles];assert.equal(shots.length,3);assert.ok(shots.every(p=>p.nativeHouYiMagicAmount.rawNormalAmount===10));f.g.updateProjectiles(.016,16);
});
test('pause, both owners, prepared integer basis and established death policy keep caches independent',()=>{
 const f=fixture();f.p.power=100.9;f.g.paused=true;f.g.buyItem('1232');assert.equal(f.p.power,310);assert.equal(f.g.updateNativeLogic(66),false);f.g.paused=false;tick(f.g);assert.equal(f.p.power,403);f.g.buyItem('1232',f.t.id);assert.equal(f.t.power,210);tick(f.g);assert.equal(f.t.power,273);assert.equal(f.p.power,403);f.p.dead=true;tick(f.g);assert.equal(f.p.power,403);
 const rejected=fixture();rejected.p.gold=0;assert.equal(rejected.g.buyItem('1232'),false);assert.equal(rejected.g.equipmentSavantState(),undefined);
});
test('catalog purchases, real cast, both owners and deferred sales replay and rewind exactly',async()=>{
 const s=new SimulationSession(config());for(let i=0;i<3;i++)s.command('duel-fund-equipment');s.command('duel-buy-equipment',{itemId:'1232',owner:'player'});s.advance(1);s.command('duel-s1');s.advance(30);s.command('duel-buy-equipment',{itemId:'1232',owner:'opponent'});s.advance(1);s.command('duel-sell-equipment',{itemId:'1232',owner:'player'});s.advance(1);const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);
 const timeline=new SimulationTimeline(s),opts={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};await timeline.seek(0,opts);assert.equal(timeline.session.game.equipmentSavantState().finalRatio68,0);await timeline.seek(replay.frames,opts);assert.deepEqual(timeline.session.toReplay(),replay);
});
