import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {BROWSER_ARCANE_BOOTS_PROFILE as profile} from '../src/browser-arcane-boots-profile.ts';
const {BrowserArcaneBoots,SimulationSession,SimulationTimeline,rescaleNativePool,nativeRecoveryManaRequestPrepared}=await compileSimulation("export{BrowserArcaneBoots}from'./browser-arcane-boots';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';export{rescaleNativePool}from'./native-pool-ratio';export{nativeRecoveryManaRequestPrepared}from'./native-recovery-mana';");
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(read('public'+profile.manaProofUrl));
const admission={actualFunction58AndLiteralParameters:true,validTargetAndResourceHandles:true,noOtherAmountTermsOrParameterOverrides:true,neutralEnergyPreSetterHooks:true};
const config=(hero='angela',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:1,rank:1,spinTarget:'hero'});
function fixture(hero='angela'){
 const session=new SimulationSession(config(hero)),g=session.duel.game,p=session.duel.player,target=session.duel.target;
 p.gold=target.gold=30000;return{session,g,p,target};
}
function step(g,ms){assert.equal(g.updateNativeLogic(ms),true);assert.equal(g.updateNativeActors(ms),true);}
function advance(g,ms){while(ms>0){const delta=Math.min(ms,1000);step(g,delta);ms-=delta;}}
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});
test('Arcane mana projection preserves selected native lookup, constructor, duration and request fixtures',()=>{
 assert.equal(sha(read('public'+profile.manaProofUrl)),profile.manaProofSha256);
 assert.deepEqual([profile.manaAmount,profile.manaFrequencyMs,profile.manaCalculationType,profile.manaResourceKind,profile.actionDurationMs],[10,5000,0,0,1073741823]);
 for(const name of ['arcane-mana-timing','mana-level-order']){
  const p=JSON.parse(read('public/reference/native-equipment/'+name+'.json'));
  for(const dep of [...(p.dependencies??[]),...(p.harnessInputs??[])])assert.equal(sha(read(dep.path??('public'+dep.url))),dep.sha256,dep.path??dep.url);
  for(const region of p.code??[]){const bytes=Buffer.from(region.bytesHex,'hex');assert.equal(bytes.length,region.length);assert.equal(sha(bytes),region.sha256);}
 }
 for(const f of proof.manaRequestFixtures)assert.deepEqual(nativeRecoveryManaRequestPrepared(f.input,admission),f.request);
 assert.equal(proof.selectedRows[1].lookup.found,false,'auxiliary has no function58, rather than a zero amount');
});
test('Arcane normal periodic updates match every eligible original Enter/Update/Leave trace',()=>{
 for(const fixture of proof.periodicFixtures.filter(f=>f.eligible)){
  const phases=[],model=new BrowserArcaneBoots(true,phase=>phases.push(phase));model.add('one',0,1);
  assert.deepEqual(phases.splice(0),[0]);let previous=0;
  for(const observation of fixture.observations.filter(o=>o.stage==='update')){
   model.advanceActions(observation.relativeMs-previous);previous=observation.relativeMs;
   assert.deepEqual(phases.splice(0),observation.phases.map(p=>p.phase));
   assert.equal(model.inspect().main.manaAccumulatorMs,observation.accumulator);
   assert.equal(model.inspect().main.actionMs,observation.previous);
  }
  model.remove('one',1);assert.deepEqual(phases,[],'Leave emits no mana');
 }
});
test('positive initial delta starts from zero; preserved main copies do not restart or advance its clock',()=>{
 const phases=[],m=new BrowserArcaneBoots(true,p=>phases.push(p));m.add('first',0,1,66);
 assert.deepEqual(phases,[0]);assert.equal(m.inspect().main.manaAccumulatorMs,66);
 m.advanceActions(4900);m.add('second',1,1,66);assert.equal(m.inspect().main.manaAccumulatorMs,4966);assert.deepEqual(phases,[0]);
 m.remove('second',1,66);m.advanceActions(34);assert.deepEqual(phases,[0,1]);
 m.add('third',2,1);m.remove('first',1,66);assert.deepEqual(phases,[0,1,0]);assert.equal(m.inspect().main.sourceKey,'third');assert.equal(m.inspect().main.manaAccumulatorMs,66);
 m.refreshLevel(2,66);assert.deepEqual(phases,[0,1,0,0]);assert.equal(m.inspect().main.manaAccumulatorMs,66);
 assert.throws(()=>m.advanceActions(-1),/delta/);assert.throws(()=>m.add('bad',3,1,0.5),/delta/);
});
test('finite negative-duration sentinel retains final update and stops without invented reentry',()=>{
 const phases=[],m=new BrowserArcaneBoots(true,p=>phases.push(p));m.add('one',0,1);assert.equal(m.advanceActions(profile.actionDurationMs),false);
 assert.equal(m.inspect().main.actionMs,profile.actionDurationMs);assert.deepEqual(phases,[0,1]);
 assert.equal(m.advanceActions(1),true);assert.equal(m.inspect().main,null);assert.equal(m.inspect().auxiliary,null);assert.equal(m.flatPenetration(),0);
 m.refreshLevel(2);assert.deepEqual(phases,[0,1]);assert.equal(m.flatPenetration(),0);
});
test('Game Magic owners receive entry and exact five-second pulses while Arthur has no Magic restoration',()=>{
 for(const hero of ['arthur','angela','hou-yi']){
  const {g,p}=fixture(hero);p.mana=0;assert.equal(g.buyItem('1424'),true);const expected=hero==='arthur'?0:10;
  assert.equal(p.mana,expected);advance(g,4999);assert.equal(p.mana,expected);step(g,1);assert.equal(p.mana,expected*2);
  assert.equal(g.equipmentArcaneBootsState().main.manaAccumulatorMs,0);
  advance(g,4999);assert.equal(p.mana,expected*2);step(g,1);assert.equal(p.mana,expected*3);
 }
});
test('mana uses the shared integer request/clamp and ignores HP healing reduction',()=>{
 const {g,p}=fixture();p.mana=p.maxMana-3;g.buyItem('1424');assert.equal(p.mana,p.maxMana);
 p.mana=12.9;g.ordinaryHealingAmount=()=>{throw Error('Mana must not use HP modifiers');};advance(g,5000);assert.equal(p.mana,22);
 const oldMax=p.maxMana;g.sellItem(0);const afterSale=rescaleNativePool(22,oldMax,p.maxMana);advance(g,5000);assert.equal(p.mana,afterSale);assert.equal(g.equipmentArcaneBootsState(),undefined);assert.equal(g.equipmentArcaneBoots.size,0);
});
test('two owners and duplicate sale/promotion keep independent clocks and one active mana worker',()=>{
 const {g,p,target}=fixture('hou-yi');p.mana=target.mana=0;g.buyItem('1424');advance(g,2000);g.buyItem('1424',target.id);assert.equal(target.mana,10);
 assert.equal(g.equipmentArcaneBootsState(target.id).main.actionMs,1000,'between-pass startup uses last admitted full delta');
 const oldMax=p.maxMana;g.buyItem('1424');const duplicateMana=rescaleNativePool(10,oldMax,p.maxMana);assert.equal(p.mana,duplicateMana);advance(g,2000);assert.equal(p.mana,duplicateMana);assert.equal(target.mana,10);
 g.sellItem(1);step(g,1000);assert.equal(p.mana,20);assert.equal(target.mana,10);step(g,1000);assert.equal(target.mana,20);
 g.buyItem('1424');g.sellItem(0);assert.equal(p.mana,30,'promotion enters exactly one new main');
 assert.equal(g.equipmentArcaneBootsState().main.manaAccumulatorMs,1000);assert.equal(target.mana,20);
});
test('level refresh snapshots pre-callback mana and exposes new maximum inside callback',()=>{
 const {g,p}=fixture();p.mana=0;g.buyItem('1424');advance(g,4000);p.mana=100;p.hp=1000;
 const oldMana=p.mana,oldMax=p.maxMana,oldHp=p.hp,oldMaxHp=p.maxHp,requests=[],original=g.restoreArcaneBootsMana.bind(g);
 g.restoreArcaneBootsMana=(unit,phase)=>{requests.push({phase,maximum:unit.maxMana});original(unit,phase);requests.at(-1).after=unit.mana;};
 g.gainXp(p,p.xpNext-p.xp);assert.equal(requests.length,1);assert.equal(requests[0].maximum,p.maxMana);assert.equal(requests[0].after,110);
 assert.equal(p.mana,rescaleNativePool(oldMana,oldMax,p.maxMana));assert.equal(p.hp,rescaleNativePool(oldHp,oldMaxHp,p.maxHp));
 assert.equal(g.equipmentArcaneBootsState().main.manaAccumulatorMs,1000,'refresh resets and admits last full delta');
 g.gainXp(p,0);assert.equal(requests.length,1,'same level never refreshes');
 p.mana=0;g.gainXp(p,p.xpNext-p.xp);assert.equal(requests.at(-1).after,10);assert.equal(p.mana,0,'outer snapshot overwrites entry restoration');
});
test('native level-order fixture requests retain saved current mana despite immediate function58 callback',()=>{
 const proof=JSON.parse(read('public/reference/native-equipment/mana-level-order.json'));
 for(const f of proof.fixtures){
  for(const request of f.native58Requests)assert.deepEqual(nativeRecoveryManaRequestPrepared(request.input,admission),request.request);
  if(f.mpSetterRequests.length){const newMax=f.timeline.filter(e=>e.event==='readCurrentMaxMana').at(-1)?.amount??f.input.oldMaxMana;assert.equal(f.mpSetterRequests.at(-1),rescaleNativePool(f.input.currentMana,f.input.oldMaxMana,newMax));}
  if(f.native58Requests.length){const events=f.timeline.map(e=>e.event);assert.ok(events.indexOf('snapshotMana')<events.indexOf('native58SetterRequest'));assert.ok(events.indexOf('native58SetterRequest')<events.indexOf('outerMpSetter'));}
 }
});
test('Actor-phase refresh receives the admitted full frame delta and is not visited again in that frame',()=>{
 const {g,p}=fixture();p.mana=0;g.buyItem('1424');advance(g,4000);
 const original=g.updatePlayer.bind(g);let leveled=false;g.updatePlayer=(...args)=>{if(!leveled){g.gainXp(p,p.xpNext-p.xp);leveled=true;}return original(...args);};
 step(g,66);assert.equal(g.equipmentArcaneBootsState().main.actionMs,66);step(g,66);assert.equal(g.equipmentArcaneBootsState().main.actionMs,132);
});
test('pause freezes clocks; prepared purchases while paused start at zero delta',()=>{
 const {g,p}=fixture();p.mana=0;advance(g,66);g.paused=true;g.buyItem('1424');assert.equal(p.mana,10);assert.equal(g.equipmentArcaneBootsState().main.actionMs,0);
 assert.equal(g.updateNativeLogic(1000),false);assert.equal(g.equipmentArcaneBootsState().main.actionMs,0);
 g.paused=false;advance(g,4999);assert.equal(p.mana,10);step(g,1);assert.equal(p.mana,20);
});
test('empty-mana preparation and passive pulses reproduce through replay and backward seek',async()=>{
 const s=new SimulationSession(config());s.command('duel-fund-equipment');s.command('duel-player-empty-mana');s.command('duel-buy-equipment',{itemId:'1424',owner:'player'});
 assert.equal(s.duel.player.mana,10);s.advance(75);assert.equal(s.duel.player.mana,10);s.advance(1);assert.equal(s.duel.player.mana,20);
 s.command('duel-opponent-empty-mana');s.command('duel-buy-equipment',{itemId:'1424',owner:'opponent'});const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);
 const timeline=new SimulationTimeline(s);await timeline.seek(0,options());assert.equal(timeline.session.duel.player.mana,10);await timeline.seek(76,options());assert.deepEqual(timeline.session.toReplay(),replay);
});
test('mana preparation rejects NoEnergy, nonhero and dead recipients',()=>{
 const arthur=new SimulationSession(config('arthur'));assert.match(arthur.command('duel-player-empty-mana'),/no Magic/);arthur.command('duel-fund-equipment');arthur.command('duel-buy-equipment',{itemId:'1424',owner:'player'});assert.equal(arthur.duel.player.maxMana,0);assert.match(arthur.command('duel-player-empty-mana'),/no Magic/);
 for(const kind of ['minion','jungle','tower'])assert.match(new SimulationSession(config('angela',kind)).command('duel-opponent-empty-mana'),/requires a hero/);
 const s=new SimulationSession(config());s.command('duel-player-die');assert.match(s.command('duel-player-empty-mana'),/dead/);
});

test('death policy advances the owned clock, suppresses dead restoration and resumes without catch-up',()=>{
 const {g,p}=fixture();p.mana=0;g.buyItem('1424');p.dead=true;p.respawn=100;advance(g,5000);assert.equal(p.mana,10);assert.equal(g.equipmentArcaneBootsState().main.manaAccumulatorMs,0);
 p.dead=false;advance(g,4999);assert.equal(p.mana,10);step(g,1);assert.equal(p.mana,20);
});
test('legacy combined update advances the same equipment clock and final sale stops it',()=>{
 const {g,p}=fixture();p.mana=0;g.buyItem('1424');for(let i=0;i<125;i++)g.update(.04);assert.equal(p.mana,20);
 assert.equal(g.equipmentArcaneBootsState().main.actionMs,5000);g.sellItem(0);const mana=p.mana;for(let i=0;i<125;i++)g.update(.04);assert.equal(p.mana,mana);
});
