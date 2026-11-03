import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {BROWSER_ETERNITY_BLADE_PROFILE as P} from '../src/browser-eternity-blade-profile.ts';
const {BrowserEternityBlade:Model,nativeEternityCriticalConversionPrepared:convert,nativeEternityCriticalEffectPrepared:effect,SimulationSession,SimulationTimeline}=await compileSimulation("export{BrowserEternityBlade}from'./browser-eternity-blade';export*from'./native-eternity-critical';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const config=(hero='hou-yi')=>({scenario:'hero-duel',hero,duelTarget:'hero',seed:1,rank:1,spinTarget:'hero'});
function fixture(hero='hou-yi'){const s=new SimulationSession(config(hero)),g=s.game,p=s.duel.player,t=s.duel.target;p.gold=t.gold=30000;return{s,g,p,t};}
function tick(g,ms=66){assert.equal(g.updateNativeLogic(ms),true);assert.equal(g.updateNativeActors(ms),true);}
function equip(f,unit=f.p){assert.equal(f.g.buyItem('1133',unit.id),true);tick(f.g,1);assert.equal(f.g.equipmentEternityState(unit.id).bonusRaw,11500);}
function random(value,run){const previous=Math.random;Math.random=()=>value;try{return run();}finally{Math.random=previous;}}
test('Eternity projection retains exact programs, selected groups, native proof chains and source bytes',()=>{
 for(const proof of Object.values(P.proofs)){
  const bytes=read('public'+proof.url);assert.equal(sha(bytes),proof.sha256);const source=JSON.parse(bytes);
  for(const dep of [...(source.dependencies??[]),...(source.harnessInputs??[])])assert.equal(sha(read(dep.path)),dep.sha256,dep.path);
  for(const region of [...(source.code??[]),...(source.getterCode??[])])if(region.bytesHex){const raw=Buffer.from(region.bytesHex,'hex');assert.equal(raw.length,region.length);assert.equal(sha(raw),region.sha256);}
 }
 const source=JSON.parse(read('public'+P.proofs.program.url));assert.deepEqual(source.item.effects.map(e=>[e.dwID,e.wUniquePassiveGroup]),[[911330,11330],[911332,11332]]);
 assert.equal(source.absentLegacyDirectEffect.directReferences,0);for(const r of source.selectedRows)assert.equal(sha(Buffer.from(r.program.bytesHex,'hex')),r.program.sha256);
 assert.deepEqual([P.itemId,P.flatCriticalEffect,P.conversionCoefficient,P.conversionCap],[1133,2000,5000,3000]);
});
test('native conversion keeps signed32 multiplication, truncation and positive upper-cap semantics',()=>{
 for(const [rate,expected]of [[0,0],[1,0],[3,1],[2000,1000],[4000,2000],[6000,3000],[8000,3000],[-3,-1],[1000000,70503]]){
  const cap=rate===1000000?0:3000;assert.equal(convert(rate,5000,cap),expected);
 }
 assert.equal(convert(1000000,5000,3000),3000);assert.throws(()=>convert(0.5,5000,3000),/signed32/);
 assert.equal(effect(8500,2000,1000,15000,true),11500);assert.equal(effect(8500,10000,3000,15000,true),15000);assert.equal(effect(2147483647,2000,0,15000,true),0);
});
test('prepared helpers match every neutral original101 lifecycle/update and57 total fixture',()=>{
 const proof=JSON.parse(read('public'+P.proofs.conversion.url));let sequences=0,samples=0;
 for(const f of proof.fixtures){
  const x=f.input;if(x.targetExtra54!==0||x.targetRatio60!==10000)continue;
  for(const step of f.steps){const converted=step.stage==='leave'?0:convert(step.sourceCurrent14,5000,3000);assert.equal(converted,step.cachedContribution);assert.equal(effect(x.targetBase48,x.targetFlat58,converted,x.targetUpper6c,true),step.targetProperty12);samples++;}sequences++;
 }
 assert.equal(sequences,18);assert.equal(samples,56);
 const stat=JSON.parse(read('public'+P.proofs['critical-stat'].url));for(const f of stat.totalFixtures)assert.equal(effect(f.input.baseRaw,f.input.flat58,0,f.input.upper6c,true),f.getterTotal);
});
test('deferred entry/Leave and duplicate promotion preserve exactly one matched passive pair',()=>{
 const m=new Model(true);m.sourceRateChanged(2000);m.add('one');assert.equal(m.flat58(),0);m.advanceActions(0);assert.equal(m.convertedEffect(),0);m.advanceActions(1);assert.equal(m.flat58(),2000);assert.equal(m.convertedEffect(),1000);
 const before=m.inspect().effects;m.add('two');assert.deepEqual(m.inspect().effects,before);m.remove('two');assert.deepEqual(m.inspect().effects,before);
 m.add('three');m.remove('one');assert.equal(m.flat58(),2000);m.flushStops();assert.equal(m.flat58(),0);m.advanceActions(1);assert.equal(m.flat58(),2000);assert.equal(m.inspect().effects[0].sourceKey,'three');
 m.remove('three');assert.equal(m.empty(),false);assert.equal(m.convertedEffect(),1000);m.flushStops();assert.equal(m.empty(),true);assert.equal(m.flat58(),0);assert.equal(m.convertedEffect(),0);assert.throws(()=>new Model(false),/Ordinary/);
});
test('source notifications update only active conversion, preserve the Action clocks and respect its cap',()=>{
 const m=new Model(true);m.sourceRateChanged(2000);m.add('one');m.sourceRateChanged(4000);assert.equal(m.convertedEffect(),0);m.advanceActions(66);assert.equal(m.convertedEffect(),2000);const before=m.inspect().effects;
 m.sourceRateChanged(8000);assert.equal(m.convertedEffect(),3000);m.sourceRateChanged(800);assert.equal(m.convertedEffect(),400);assert.deepEqual(m.inspect().effects,before);
 m.advanceActions(P.actionDurationMs-66);assert.equal(m.flat58(),2000);m.advanceActions(1);assert.equal(m.flat58(),2000,'deferred expiry waits Leave');m.flushStops();assert.equal(m.flat58(),0);assert.equal(m.convertedEffect(),0);m.sourceRateChanged(4000);assert.equal(m.convertedEffect(),0);
});
test('Game purchase adds raw attack/rate immediately and defers both extra critical effects to Action',()=>{
 const f=fixture(),attack=f.p.attack;assert.equal(f.g.buyItem('1133'),true);assert.equal(f.p.attack,attack+120);assert.deepEqual(f.g.captureOrdinaryCritical(f.p),{rateRaw:2000,bonusRaw:8500});assert.equal(f.g.equipmentEternityState().flat58,0);
 tick(f.g,1);assert.deepEqual(f.g.captureOrdinaryCritical(f.p),{rateRaw:2000,bonusRaw:11500});assert.equal(f.g.equipmentEternityState().convertedEffect,1000);
});
test('extra raw critical items update the cached conversion synchronously without restarting the passive',()=>{
 const f=fixture();equip(f);const before=f.g.equipmentEternityState().effects;f.g.buyItem('1113');assert.deepEqual(f.g.captureOrdinaryCritical(f.p),{rateRaw:2800,bonusRaw:11900});assert.equal(f.g.equipmentEternityState().convertedEffect,1400);assert.deepEqual(f.g.equipmentEternityState().effects,before);
 f.g.sellItem(1);assert.equal(f.g.captureOrdinaryCritical(f.p).bonusRaw,11500);assert.deepEqual(f.g.equipmentEternityState().effects,before);
});
test('duplicate blades stack raw stats but not flat passive; conversion caps after three copies',()=>{
 const f=fixture();equip(f);for(let count=2;count<=5;count++){f.g.buyItem('1133');assert.equal(f.g.equipmentEternityState().flat58,2000);assert.equal(f.g.captureOrdinaryCritical(f.p).bonusRaw,10500+Math.min(count*1000,3000));}
 assert.equal(f.g.captureOrdinaryCritical(f.p).rateRaw,10000);const before=f.g.equipmentEternityState().effects;f.g.sellItem(4);assert.deepEqual(f.g.equipmentEternityState().effects,before);assert.equal(f.g.captureOrdinaryCritical(f.p).bonusRaw,13500);
});
test('final sale first changes live source critical rate; entered target modifiers persist until stop drain',()=>{
 const f=fixture();equip(f);f.g.buyItem('1113');f.g.sellItem(0);assert.deepEqual(f.g.captureOrdinaryCritical(f.p),{rateRaw:800,bonusRaw:10900});assert.equal(f.g.equipmentEternityState().convertedEffect,400);tick(f.g,1);assert.equal(f.g.equipmentEternityState(),undefined);assert.deepEqual(f.g.captureOrdinaryCritical(f.p),{rateRaw:800,bonusRaw:8500});assert.equal(f.g.equipmentEternityBlade.size,0);
});
test('all three real basic attacks use215% before armor and shields when their critical roll succeeds',()=>{
 for(const hero of ['arthur','angela','hou-yi']){
  const f=fixture(hero);equip(f);f.t.armor=0;f.t.shield=25;const hp=f.t.hp;
  random(0,()=>{f.g.basicAttack(f.p,f.t);for(let i=0;i<40;i++)f.g.updateProjectiles(.066,66);});
  const d=f.g.renderState().criticalHits.latest;assert.equal(d.bonusRaw,11500);assert.equal(d.critical,true);assert.equal(d.after,Math.trunc(d.before*21500/10000));assert.equal(hp-f.t.hp,d.after-25);
 }
});
test('ranged release snapshots retain Eternity bonus and raw attack after final sale',()=>{
 for(const hero of ['angela','hou-yi']){
  const f=fixture(hero);equip(f);
  random(0,()=>{f.g.basicAttack(f.p,f.t);for(let i=0;i<15&&!f.g.projectiles.some(p=>p.nativeCritical);i++)f.g.updateProjectiles(.066,66);
   assert.ok(f.g.projectiles.some(p=>p.nativeCritical?.bonusRaw===11500));f.g.sellItem(0);tick(f.g,1);assert.equal(f.g.captureOrdinaryCritical(f.p),undefined);for(let i=0;i<40;i++)f.g.updateProjectiles(.066,66);
  });
  assert.equal(f.g.renderState().criticalHits.latest.bonusRaw,11500);
 }
});
test('ordinary skill eligibility and target control remain independent of Eternity critical damage',()=>{
 const f=fixture('angela');equip(f);f.g.castSkill(0);random(0,()=>{for(let i=0;i<40;i++)f.g.updateProjectiles(.066,66);});assert.equal(f.g.renderState().criticalHits.rolls,0);assert.ok(f.t.hp<f.t.maxHp);
});
test('both owners, pause and existing death/revive inventory policy keep passive state independent',()=>{
 const f=fixture();f.g.paused=true;f.g.buyItem('1133');assert.equal(f.g.updateNativeLogic(66),false);assert.equal(f.g.equipmentEternityState().flat58,0);f.g.paused=false;tick(f.g);f.g.buyItem('1133',f.t.id);assert.equal(f.g.equipmentEternityState(f.t.id).flat58,0);tick(f.g);assert.equal(f.g.equipmentEternityState(f.t.id).bonusRaw,11500);
 f.g.buyItem('1113');assert.equal(f.g.equipmentEternityState().bonusRaw,11900);assert.equal(f.g.equipmentEternityState(f.t.id).bonusRaw,11500);f.p.dead=true;tick(f.g);assert.equal(f.g.equipmentEternityState().bonusRaw,11900);f.p.dead=false;
});
test('catalog equipment and real guaranteed-critical attacks reproduce through replay and rewind',async()=>{
 const s=new SimulationSession(config());for(let i=0;i<5;i++)s.command('duel-fund-equipment');for(let i=0;i<5;i++)s.command('duel-buy-equipment',{itemId:'1133',owner:'player'});s.advance(1);s.command('duel-attack');s.advance(30);assert.ok(s.game.renderState().criticalHits.hits);
 s.command('duel-buy-equipment',{itemId:'1133',owner:'opponent'});s.advance(1);s.command('duel-sell-equipment',{itemId:'1133',owner:'player'});s.advance(1);const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);
 const timeline=new SimulationTimeline(s),opts={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};await timeline.seek(0,opts);assert.equal(timeline.session.game.equipmentEternityState().flat58,0);await timeline.seek(replay.frames,opts);assert.deepEqual(timeline.session.toReplay(),replay);
});

test('source critical snapshots compose with target shield and live Fortitude in their separate native stages',()=>{
 const f=fixture();equip(f);assert.equal(f.g.buyItem('1421',f.t.id),true);f.t.armor=0;f.t.shield=25;const hp=f.t.hp;
 random(0,()=>{f.g.basicAttack(f.p,f.t);for(let i=0;i<40;i++)f.g.updateProjectiles(.066,66);});
 const d=f.g.renderState().criticalHits.latest;assert.equal(d.bonusRaw,11500);assert.equal(hp-f.t.hp,Math.trunc((d.after-25)*9400/10000));
});
