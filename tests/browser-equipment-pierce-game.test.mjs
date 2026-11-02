import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
import {BROWSER_PERCENT_PIERCE_PROFILE as profile} from '../src/browser-percent-pierce-profile.ts';
const {Game,sourceToSimulation,nativeArmorStage,SimulationSession,SimulationTimeline}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{nativeArmorStage}from'./native-mitigation';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const config=(hero='angela',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:1,rank:1,spinTarget:'hero'});
const frame=(g,ms=66)=>g.updateProjectiles(ms/1000,ms);
function fixture(hero='angela',owned=true){
 const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.gold=30000;p.hp=1000;
 const target=g.createUnit('hero','red',sourceToSimulation({x:-14,z:-20}),{heroId:hero==='arthur'?'angela':'arthur',hp:10000,maxHp:10000,armor:600,magicArmor:600});target.gold=30000;
 if(owned)assert.equal(g.buyItem('1231'),true);return{g,p,target};
}
function observe(g){
 const stages=[],hits=[],stage=g.magicalArmorStage.bind(g),damage=g.applyDamageAmount.bind(g);
 g.magicalArmorStage=(target,amount,snapshot)=>{const result=stage(target,amount,snapshot);stages.push({targetId:target.id,amount,flat:snapshot?.flat??0,percent:snapshot?.percent??0,...result});return result;};
 g.applyDamageAmount=(...args)=>{if(args[6]===1)hits.push({id:args[5],...stages.at(-1)});return damage(...args);};return{stages,hits};
}
function arrows({strong=false,volley=false,owned=true}={}){
 const f=fixture('hou-yi',owned);f.p.power=1000;f.p.attack=333;f.p.skillRanks[0]=3;f.g.preparedHeroAttackSpeedRaw=()=>0;
 if(strong)for(let i=0;i<3;i++)f.g.applyHouYiPassiveHit(f.p,'ordinary-main',16);if(volley)f.g.enterHouYiVolley(f.p);
 return f;
}
const finish=g=>{for(let i=0;i<35;i++)frame(g,33);};
test('Void Staff profile is bound to the original fn60 Property34 flat58 and snapshot proofs',()=>{
 assert.equal(sha(read('public'+profile.proofUrl)),profile.proofSha256);assert.equal(profile.amountRaw,4500);assert.equal(profile.uniqueGroup,1231);assert.equal(profile.upperRaw,0);
 for(const name of ['percent-pierce','pierce-snapshot','flat-pierce']){
  const proof=JSON.parse(read('public/reference/native-equipment/'+name+'.json'));
  for(const d of proof.dependencies)assert.equal(sha(read(d.path??('public'+d.url))),d.sha256,d.path??d.url);
 }
 const proof=JSON.parse(read('public'+profile.proofUrl));assert.equal(proof.fixtures.length,6);
 for(const f of proof.fixtures){assert.equal(f.steps[0].getterTotal,Math.max(0,f.initialFlat58+4500));assert.equal(f.steps[1].getterTotal,Math.max(0,f.initialFlat58));}
 const snapshot=JSON.parse(read('public/reference/native-equipment/pierce-snapshot.json'));
 assert.equal(snapshot.fixtures.length,5);for(const f of snapshot.fixtures){assert.deepEqual(f.hurt,f.effectiveGetterInputs);assert.equal(f.getterCalls,4);assert.equal(f.builderDoesNotRereadSource,true);}
});
test('unique Void Staff passive survives duplicate ownership and removes only after the last copy',()=>{
 const {g,p}=fixture();assert.deepEqual(g.equipmentPenetrationState(),{magicalFlat:0,magicalPercent:4500});const initial=g.captureMagicPenetration(p);
 assert.equal(g.buyItem('1231'),true);assert.equal(g.equipmentMagicalPierce.get(p).count,2);assert.equal(g.captureMagicPenetration(p),initial);assert.equal(g.equipmentPenetrationState().magicalPercent,4500);
 g.sellItem(0);assert.equal(g.captureMagicPenetration(p),initial);g.sellItem(0);assert.equal(g.captureMagicPenetration(p),undefined);
 assert.deepEqual(initial,{flat:0,percent:4500});assert.deepEqual(g.equipmentPenetrationState(),{magicalFlat:0,magicalPercent:0});
 p.gold=0;assert.equal(g.buyItem('1231'),false);assert.equal(g.captureMagicPenetration(p),undefined);assert.equal(g.equipmentPenetrationState(999999),undefined);
});
test('penetration belongs to the selected equipment owner and recipe/stat application remains separate',()=>{
 const f=fixture('angela',false),beforePower=f.p.power;assert.equal(f.g.buyItem('1231',f.target.id),true);
 assert.equal(f.g.equipmentPenetrationState(f.target.id).magicalPercent,4500);assert.equal(f.g.equipmentPenetrationState().magicalPercent,0);assert.equal(f.p.power,beforePower);
 assert.equal(f.g.buyItem('1243'),true);assert.equal(f.g.buyItem('1231'),true);assert.deepEqual(f.p.inventory,['1231']);assert.equal(f.g.equipmentPenetrationState().magicalPercent,4500);assert.equal(f.p.power,beforePower+210);
 f.g.sellItem(0,f.target.id);assert.equal(f.g.equipmentPenetrationState(f.target.id).magicalPercent,0);assert.equal(f.g.equipmentPenetrationState().magicalPercent,4500);
});
test('mixed packets use45% only for magical armor and preserve the original two integer divisions',()=>{
 const f=fixture();f.g.applyHouYiImpactPackets(f.p,f.target,[{combineId:169020,rawNormalAmount:1000,damageType:0},{combineId:169021,rawNormalAmount:1000,damageType:1}],undefined,undefined,undefined,f.g.captureMagicPenetration(f.p));
 assert.equal(f.target.hp,10000-500-645);
 assert.equal(f.g.magicalArmorStage(f.target,1000,f.g.captureMagicPenetration(f.p)).effectiveDefense,330);
 f.target.magicArmor=0;assert.equal(f.g.magicalArmorStage(f.target,1000,f.g.captureMagicPenetration(f.p)).damage,1000,'penetration does not amplify zero armor');
});
test('all active and standalone magical hero packets consume source penetration in their real Game paths',()=>{
 const cases=[['angela','duel-s1',[142100,142900]],['angela','duel-s2',[142200,142900]],['angela','duel-r',[142300,142900]],['arthur','duel-s1',[166141]],['arthur','duel-r',[166300,166310]],['hou-yi','duel-s2',[169200,169210]]];
 for(const [hero,command,ids] of cases){
  const s=new SimulationSession(config(hero));s.command('duel-fund-equipment');s.command('duel-buy-void-staff');s.duel.target.hp=s.duel.target.maxHp=20000;s.duel.target.magicArmor=600;const observed=observe(s.game);
  s.command(command);if(hero==='arthur'&&command==='duel-s1')s.command('duel-hold-attack');s.advance(60);
  assert.deepEqual([...new Set(observed.hits.map(h=>h.id))].sort(),ids.sort(),hero+command);
  for(const h of observed.hits){assert.equal(h.percent,4500);assert.equal(h.effectiveDefense,330);assert.equal(h.damage,nativeArmorStage({amount:h.amount,defense:600,targetLevel:1,flatPenetration:0,percentPenetrationBasisPoints:4500,damageType:1}).damage);}
 }
});
test('strengthened and volley companion arrows retain release penetration after sale',()=>{
 for(const volley of [false,true])for(const strong of [false,true]){
  if(!volley&&!strong)continue;const f=arrows({strong,volley}),o=observe(f.g);f.g.basicAttack(f.p,f.target);frame(f.g,201);f.g.sellItem(0);finish(f.g);
  assert.deepEqual(o.hits.map(h=>h.id),volley?strong?[169041,169041,169041]:[169021]:[169011,169011,169011]);assert.ok(o.hits.every(h=>h.percent===4500));assert.equal(f.g.equipmentPenetrationState().magicalPercent,0);
 }
});
test('ordinary extra companions inherit query penetration while strengthened extras have no magical packet',()=>{
 for(const strong of [false,true]){
  const f=arrows({strong,volley:true}),o=observe(f.g);f.target.pos=sourceToSimulation({x:-20,z:-14});f.g.createUnit('hero','red',sourceToSimulation({x:-18,z:-16}),{heroId:'angela',hp:10000,maxHp:10000,armor:600,magicArmor:600});
  f.g.basicAttack(f.p,f.target);frame(f.g,200);f.g.houYiS1Casts=[];f.g.sellItem(0);finish(f.g);assert.deepEqual(o.hits.map(h=>h.id),strong?[]:[169031]);assert.ok(o.hits.every(h=>h.percent===4500));
 }
});
test('later purchases do not add penetration to released arrows; active amount ticks see current ownership',()=>{
 const f=arrows({strong:true,owned:false}),o=observe(f.g);f.g.basicAttack(f.p,f.target);frame(f.g,201);f.g.buyItem('1231');finish(f.g);assert.equal(o.hits.length,3);assert.ok(o.hits.every(h=>h.percent===0));
 const a=fixture(),seen=observe(a.g);a.g.dealAngelaS1Damage(a.p,a.target,66);a.g.sellItem(0);a.g.dealAngelaS1Damage(a.p,a.target,66);assert.deepEqual(seen.hits.map(h=>h.percent),[4500,4500,0,0]);
});
test('target armor remains an impact-time input for source snapshots',()=>{
 const f=arrows({strong:true}),o=observe(f.g);f.g.basicAttack(f.p,f.target);frame(f.g,201);f.target.magicArmor=1000;finish(f.g);assert.equal(o.hits.length,3);assert.ok(o.hits.every(h=>h.effectiveDefense===550));
});
test('physical attacks and physical-only spells ignore Void Staff penetration',()=>{
 for(const [hero,command] of [['angela','duel-attack'],['arthur','duel-s2'],['hou-yi','duel-r']]){
  const s=new SimulationSession(config(hero));s.command('duel-fund-equipment');s.command('duel-buy-void-staff');const o=observe(s.game);s.command(command);s.advance(30);assert.equal(o.stages.length,0);assert.ok(s.duel.target.hp<s.duel.target.maxHp);
 }
});
test('Void Staff lab controls, armor inspection, sale and pending input survive replay and rewind',async()=>{
 for(const kind of ['hero','minion','jungle','tower']){
  const s=new SimulationSession(config('angela',kind));assert.equal(Object.hasOwn(s.report().duel,'penetration'),false);s.command('duel-fund-equipment');assert.match(s.command('duel-buy-void-staff'),/Bought/);
  const before=s.report().duel.penetration;assert.equal(before.magicalPercent,4500);assert.equal(before.effectiveMagicDefense,Math.max(0,Math.trunc(before.targetMagicDefense*.55)));
  s.command('duel-s1');s.advance(30);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);s.command('duel-sell-void-staff');assert.equal(s.report().duel.penetration.magicalPercent,0);
  const replay=s.toReplay(),timeline=new SimulationTimeline(s),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};await timeline.seek(0,options);await timeline.seek(30,options);assert.deepEqual(timeline.session.toReplay(),replay);
 }
});
