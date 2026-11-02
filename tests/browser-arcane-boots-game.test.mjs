import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {BROWSER_ARCANE_BOOTS_PROFILE as profile} from '../src/browser-arcane-boots-profile.ts';
const {Game,BrowserArcaneBoots,sourceToSimulation,SimulationSession,SimulationTimeline}=await compileSimulation("export{Game}from'./game';export{BrowserArcaneBoots}from'./browser-arcane-boots';export{sourceToSimulation}from'./native-layout';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const level=g=>g.gainXp(g.player,g.player.xpNext-g.player.xp);
const config=(hero='angela',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:1,rank:1,spinTarget:'hero'});
const options=()=>({signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}});
function fixture(hero='angela'){
 const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.gold=30000;p.hp=1000;
 const target=g.createUnit('hero','red',sourceToSimulation({x:-14,z:-20}),{heroId:hero==='arthur'?'angela':'arthur',hp:10000,maxHp:10000,armor:600,magicArmor:600});target.gold=30000;return{g,p,target};
}
const frame=(g,ms=66)=>g.updateProjectiles(ms/1000,ms);
test('Arcane generated amounts match original growth/apply/remove fixtures and native source receipts',()=>{
 assert.equal(sha(read('public'+profile.proofUrl)),profile.proofSha256);
 const p=JSON.parse(read('public'+profile.proofUrl));
 for(const f of p.fixtures){
  const model=new BrowserArcaneBoots(true);model.add('one',0,f.input.level);const state=model.inspect(),actual=f.combineId===914245?state.main.saved114:state.auxiliary.saved114;
  assert.equal(actual,f.steps[0].cached114);model.remove('one',f.input.removeLevel);assert.equal(model.flatPenetration(),f.steps[1].property8Flat58);
 }
 const stats=JSON.parse(read('public/reference/native-equipment/arcane-stats.json'));
 for(const fixture of stats.fixtures){const model=new BrowserArcaneBoots(true),lv={60:1,73:4,120:15}[fixture.input.flat58];if(lv)model.add('one',0,lv);assert.equal(model.flatPenetration(),fixture.getterTotal);}
 for(const name of ['arcane-program','soul-level-refresh','duplicate-effects','buff-static-flags','arcane-stats']){
  const proof=JSON.parse(read('public/reference/native-equipment/'+name+'.json'));
  for(const dep of proof.dependencies??[])assert.equal(sha(read(dep.path??('public'+dep.url))),dep.sha256,dep.path??dep.url);
 }
});
test('one boot has separate native growth divisors and refreshes at every actual level, capped at15',()=>{
 const model=new BrowserArcaneBoots(true);model.add('one',0,1);assert.equal(model.flatPenetration(),60);
 const expected=[60,64,68,73,77,81,86,90,94,99,103,107,112,116,120];
 for(let lv=1;lv<=15;lv++){model.refreshLevel(lv);assert.equal(model.flatPenetration(),expected[lv-1],String(lv));}
 model.refreshLevel(16);assert.equal(model.flatPenetration(),120);model.remove('one',16);assert.equal(model.flatPenetration(),0);
 assert.throws(()=>new BrowserArcaneBoots(false),/cleared/);assert.throws(()=>model.add('bad',-1,1),/Uint32/);
});
test('duplicate main selection preserves the active record; cleared-flag removal is combine-wide without invented restoration',()=>{
 const model=new BrowserArcaneBoots(true);model.add('first',0,4);model.add('second',1,4);assert.equal(model.flatPenetration(),73);
 assert.equal(model.inspect().main.sourceKey,'first');assert.equal(model.inspect().auxiliary.sourceKey,'second');
 model.remove('second',4);assert.equal(model.flatPenetration(),72);assert.equal(model.inspect().auxiliary,null);
 model.refreshLevel(7);assert.equal(model.flatPenetration(),84,'only an existing main context refreshes');
 model.add('third',2,7);assert.equal(model.flatPenetration(),86);model.remove('first',7);
 assert.equal(model.inspect().main.sourceKey,'third');assert.equal(model.flatPenetration(),84);assert.equal(model.inspect().auxiliary,null);
 model.remove('third',7);assert.equal(model.flatPenetration(),0);assert.equal(model.empty(),true);
});
test('same-combine active preference and unsigned sequence ordering survive wrap',()=>{
 const model=new BrowserArcaneBoots(true);model.add('active',10,4);model.add('before-wrap',0xffffffff,4);model.add('after-wrap',0,4);
 assert.equal(model.inspect().main.sourceKey,'active');model.remove('active',4);assert.equal(model.inspect().main.sourceKey,'before-wrap');assert.equal(model.flatPenetration(),72);
 model.remove('before-wrap',4);assert.equal(model.inspect().main.sourceKey,'after-wrap');assert.equal(model.flatPenetration(),72);
});
test('Game purchases, Void Staff coexistence and sales publish flat-before-percent penetration without touching physical armor',()=>{
 const f=fixture();assert.equal(f.g.buyItem('1424'),true);assert.deepEqual(f.g.equipmentPenetrationState(),{magicalFlat:60,magicalPercent:0});
 assert.equal(f.g.buyItem('1231'),true);assert.deepEqual(f.g.equipmentPenetrationState(),{magicalFlat:60,magicalPercent:4500});
 const stage=f.g.magicalArmorStage(f.target,1000,f.g.captureMagicPenetration(f.p));assert.equal(stage.effectiveDefense,297);assert.equal(stage.damage,668);
 const before=f.target.hp;f.g.applyHouYiImpactPackets(f.p,f.target,[{combineId:169020,rawNormalAmount:1000,damageType:0}],undefined,undefined,undefined,f.g.captureMagicPenetration(f.p));assert.equal(before-f.target.hp,500);
 f.g.sellItem(f.p.inventory.indexOf('1231'));assert.deepEqual(f.g.equipmentPenetrationState(),{magicalFlat:60,magicalPercent:0});
 f.g.sellItem(f.p.inventory.indexOf('1424'));assert.deepEqual(f.g.equipmentPenetrationState(),{magicalFlat:0,magicalPercent:0});assert.equal(f.g.equipmentArcaneBootsState(),undefined);
});
test('soul-level changes refresh cached penetration while cap/same-level requests preserve it',()=>{
 const f=fixture();f.g.buyItem('1424');const before=f.g.captureMagicPenetration(f.p);level(f.g);assert.equal(f.p.level,2);assert.equal(f.g.equipmentPenetrationState().magicalFlat,64);assert.equal(before.flat,60);
 level(f.g);level(f.g);assert.equal(f.p.level,4);assert.equal(f.g.equipmentPenetrationState().magicalFlat,73);
 while(f.p.level<15)level(f.g);const capped=f.g.captureMagicPenetration(f.p);f.g.gainXp(f.p,5000);assert.equal(f.p.level,15);assert.equal(f.g.captureMagicPenetration(f.p),capped);assert.equal(capped.flat,120);
});
test('unrelated boots can replace movement without removing Arcane penetration; owners remain independent',()=>{
 const f=fixture();f.g.buyItem('1424');const movement=f.p.bootFlatMovementRaw;f.g.buyItem('1426');assert.ok(f.p.bootFlatMovementRaw>movement);assert.equal(f.g.equipmentPenetrationState().magicalFlat,60);
 f.g.buyItem('1424',f.target.id);f.g.gainXp(f.target,f.target.xpNext-f.target.xp);assert.equal(f.g.equipmentPenetrationState(f.target.id).magicalFlat,64);assert.equal(f.g.equipmentPenetrationState().magicalFlat,60);
 f.g.sellItem(f.p.inventory.indexOf('1426'));assert.equal(f.g.equipmentPenetrationState().magicalFlat,60);f.g.sellItem(f.p.inventory.indexOf('1424'));assert.equal(f.g.equipmentPenetrationState().magicalFlat,0);assert.equal(f.g.equipmentPenetrationState(f.target.id).magicalFlat,64);
});
test('real companion arrows retain their flat snapshot through source level-up and sale',()=>{
 const f=fixture('hou-yi');f.g.buyItem('1424');f.p.power=1000;f.p.skillRanks[0]=3;f.g.preparedHeroAttackSpeedRaw=()=>0;for(let i=0;i<3;i++)f.g.applyHouYiPassiveHit(f.p,'ordinary-main',16);
 const stages=[],original=f.g.magicalArmorStage.bind(f.g);f.g.magicalArmorStage=(target,amount,snapshot)=>{stages.push({flat:snapshot?.flat??0,result:original(target,amount,snapshot)});return stages.at(-1).result;};
 f.g.basicAttack(f.p,f.target);frame(f.g,201);level(f.g);f.g.sellItem(f.p.inventory.indexOf('1424'));for(let i=0;i<35;i++)frame(f.g,33);
 assert.equal(stages.length,3);assert.ok(stages.every(stage=>stage.flat===60&&stage.result.effectiveDefense===540));assert.equal(f.g.equipmentPenetrationState().magicalFlat,0);
});
test('ordinary death/revive inventory policy retains boot stats; rejected purchases do not create contexts',()=>{
 const f=fixture();f.p.gold=0;assert.equal(f.g.buyItem('1424'),false);assert.equal(f.g.equipmentArcaneBootsState(),undefined);f.p.gold=30000;f.g.buyItem('1424');
 f.p.dead=true;assert.equal(f.g.equipmentPenetrationState().magicalFlat,60);f.p.dead=false;assert.equal(f.g.equipmentPenetrationState().magicalFlat,60);f.g.sellItem(0);assert.equal(f.g.equipmentPenetrationState().magicalFlat,0);
});
test('catalog boot purchase, true XP level preparation and duplicate-sale state replay and rewind',async()=>{
 const s=new SimulationSession(config());s.command('duel-fund-equipment');s.command('duel-buy-equipment',{itemId:'1424',owner:'player'});
 for(let i=0;i<3;i++)assert.match(s.command('duel-level-player'),/Prepared .* XP through Game/);assert.equal(s.duel.player.level,4);assert.equal(s.report().duel.catalogEquipment.player.penetration.magicalFlat,73);
 s.command('duel-buy-equipment',{itemId:'1424',owner:'player'});s.advance(1);s.command('duel-sell-equipment',{itemId:'1424',owner:'player'});assert.equal(s.report().duel.catalogEquipment.player.penetration.magicalFlat,72);
 s.command('duel-s1');s.advance(20);const replay=s.toReplay();assert.equal(SimulationSession.fromReplay(replay).matched,true);
 const timeline=new SimulationTimeline(s);await timeline.seek(0,options());assert.equal(timeline.session.report().duel.catalogEquipment.player.penetration.magicalFlat,73);await timeline.seek(21,options());assert.deepEqual(timeline.session.toReplay(),replay);
});
test('level preparation rejects dead/nonhero owners and preserves the configured cap through replay',()=>{
 for(const kind of ['minion','jungle','tower']){const s=new SimulationSession(config('angela',kind));assert.match(s.command('duel-level-opponent'),/requires a hero/);assert.equal(s.duel.target.level,1);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);}
 const s=new SimulationSession(config());s.command('duel-player-die');assert.match(s.command('duel-level-player'),/dead/);assert.equal(s.duel.player.level,1);
 const t=new SimulationSession(config());for(let i=0;i<14;i++)t.command('duel-level-opponent');assert.equal(t.duel.target.level,15);assert.match(t.command('duel-level-opponent'),/level cap/);assert.equal(SimulationSession.fromReplay(t.toReplay()).matched,true);
});
