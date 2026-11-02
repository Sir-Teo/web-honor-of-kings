import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,getEquipment,SimulationSession,SimulationTimeline}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{getEquipment}from'./items';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const config=(hero='angela',duelTarget='hero')=>({scenario:'hero-duel',hero,duelTarget,seed:1,rank:1,spinTarget:'hero'});
const frame=(g,ms=66)=>g.updateProjectiles(ms/1000,ms);
function observe(g){
  const original=g.applyOrdinaryLifesteal.bind(g),hits=[];
  g.applyOrdinaryLifesteal=(...args)=>{const before=g.renderState().magicalLifesteal.requests;original(...args);const d=g.renderState().magicalLifesteal;if(d.requests>before)hits.push({...d.latest});};return hits;
}
function duel(hero='angela',kind='hero'){
  const s=new SimulationSession(config(hero,kind));assert.match(s.command('duel-buy-magic-lifesteal'),/Bought Mystic Page/);s.command('duel-player-low-health');return s;
}
function arrowFixture({strong=false,volley=false}={}){
  const g=new Game('hou-yi'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.gold=30000;p.hp=1000;p.power=1000;p.attack=333;p.skillRanks[0]=3;
  g.preparedHeroAttackSpeedRaw=()=>0;g.buyItem('1217');
  if(strong)for(let i=0;i<3;i++)g.applyHouYiPassiveHit(p,'ordinary-main',16);if(volley)g.enterHouYiVolley(p);
  const enemy=(dx,dz=0)=>g.createUnit('hero','red',sourceToSimulation({x:-20+dx,z:-20+dz}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
  return{g,p,target:enemy(6),enemy};
}
const finish=g=>{for(let i=0;i<35;i++)frame(g,33);};
test('all admitted magical skill paths heal from their matching packets',()=>{
  const cases=[['angela','duel-s1',[142100,142900]],['angela','duel-s2',[142200,142900]],['angela','duel-r',[142300,142900]],['arthur','duel-s1',[166141]],['arthur','duel-r',[166300,166310]],['hou-yi','duel-s2',[169200,169210]]];
  for(const [hero,command,ids] of cases){
    const s=duel(hero),g=s.game,before=s.duel.player.hp,hits=observe(g);s.command(command);if(hero==='arthur'&&command==='duel-s1')s.command('duel-hold-attack');s.advance(60);
    assert.deepEqual([...new Set(hits.map(h=>h.combineId))].sort(),ids.sort(),hero+command);
    assert.equal(s.duel.player.hp-before,hits.reduce((n,h)=>n+h.amount,0));assert.equal(g.renderState().physicalLifesteal.requests,0);
    for(const h of hits){const coefficient=[142200,142300,142900,169200,169210].includes(h.combineId)?5000:10000;assert.equal(h.amount,Math.trunc(Math.trunc(h.stageDamage*.08)*coefficient/10000));}
  }
});
test('recipe ingredients, failed buys, duplicate Tome ingredients, cap and sale update magic Property10 once',()=>{
  const g=new Game('angela'),p=g.player;p.gold=30000;
  assert.equal(g.buyItem('1217'),true);assert.equal(g.buyItem('1222'),true);assert.deepEqual(p.inventory,['1222']);
  assert.equal(g.buyItem('1222'),true);assert.equal(g.buyItem('1240'),true);assert.deepEqual(p.inventory,['1240']);
  assert.equal(g.renderState().magicalLifesteal.playerExtra54,2400);
  p.gold=0;assert.equal(g.buyItem('1217'),false);assert.equal(g.renderState().magicalLifesteal.playerExtra54,2400);
  p.gold=30000;for(let i=0;i<4;i++)assert.equal(g.buyItem('1240'),true);
  const sum=p.inventory.reduce((n,id)=>n+getEquipment(id).native.raw.dwMgcHemophagia,0);assert.equal(sum,12000);assert.equal(g.captureOrdinaryLifesteal(p,1).rateRaw,10000);
  while(p.inventory.length)g.sellItem(0);assert.equal(g.captureOrdinaryLifesteal(p,1),undefined);assert.equal(g.renderState().magicalLifesteal.playerExtra54,0);
});
test('magic recovery uses damage remaining after shields and retains overkill with the ordinary HP cap',()=>{
  const plain=duel();plain.game.dealAngelaS1Damage(plain.duel.player,plain.duel.target,66);
  const unshielded=plain.game.renderState().magicalLifesteal.latest.stageDamage;
  for(const shield of [25,10000]){
    const s=duel(),g=s.game,p=s.duel.player,t=s.duel.target,before=p.hp,hits=observe(g);t.shield=shield;
    g.dealAngelaS1Damage(p,t,66);
    if(shield===10000){assert.equal(p.hp,before);assert.equal(hits.length,0);assert.equal(t.hp,t.maxHp);}
    else {assert.equal(hits[0].stageDamage,unshielded-shield);assert.equal(p.hp-before,hits.reduce((n,h)=>n+h.amount,0));}
  }
  const s=duel(),g=s.game,p=s.duel.player,t=s.duel.target;p.hp=p.maxHp-1;t.hp=1;g.dealAngelaS1Damage(p,t,66);
  assert.equal(t.dead,true);assert.ok(g.renderState().magicalLifesteal.latest.stageDamage>1);assert.equal(p.hp,p.maxHp);
});
test('configured lane and jungle receivers admit magical recovery while structures and unknown receivers do not',()=>{
  for(const kind of ['minion','jungle']){
    const s=duel('angela',kind);s.command('duel-s1');s.advance(30);assert.ok(s.game.renderState().magicalLifesteal.requests>0,kind);
  }
  const s=duel('angela','tower'),before=s.duel.player.hp;s.command('duel-hold-attack');s.advance(60);
  assert.ok(s.duel.target.hp<s.duel.target.maxHp);assert.equal(s.duel.player.hp,before);assert.equal(s.game.renderState().magicalLifesteal.requests,0);
  const u=duel(),p=u.duel.player,t=u.duel.target;t.heroId=undefined;const hp=p.hp;u.game.dealAngelaS1Damage(p,t,66);assert.equal(p.hp,hp);
});
test('physical-only attacks, zero ordinary skill coefficients and dead sources cannot trigger magic recovery',()=>{
  for(const [hero,command] of [['arthur','duel-s2'],['hou-yi','duel-r'],['angela','duel-attack']]){
    const s=duel(hero),before=s.duel.player.hp;s.command(command);s.advance(60);assert.ok(s.duel.target.hp<s.duel.target.maxHp);assert.equal(s.duel.player.hp,before);assert.equal(s.game.renderState().magicalLifesteal.requests,0);
  }
  for(const [hero,command] of [['arthur','duel-s2'],['hou-yi','duel-r']]){
    const s=new SimulationSession(config(hero));s.command('duel-buy-lifesteal');s.command('duel-player-low-health');const hp=s.duel.player.hp;s.command(command);s.advance(60);
    assert.ok(s.duel.target.hp<s.duel.target.maxHp);assert.equal(s.duel.player.hp,hp);assert.equal(s.game.renderState().physicalLifesteal.requests,0);
  }
  const s=duel(),hp=s.duel.player.hp;s.duel.player.dead=true;s.game.dealAngelaS1Damage(s.duel.player,s.duel.target,66);assert.equal(s.duel.player.hp,hp);
});
test('strengthened and volley companion arrows heal per magical packet with release snapshots preserved through sale',()=>{
  for(const volley of [false,true])for(const strong of [false,true]){
    if(!strong&&!volley)continue;
    const f=arrowFixture({strong,volley}),hits=observe(f.g);f.g.basicAttack(f.p,f.target);frame(f.g,201);f.g.sellItem(0);finish(f.g);
    const ids=volley?strong?[169041,169041,169041]:[169021]:[169011,169011,169011];
    assert.deepEqual(hits.map(h=>h.combineId),ids);assert.ok(hits.every(h=>h.rateRaw===800));assert.equal(f.p.hp,1000+hits.reduce((n,h)=>n+h.amount,0));
    assert.equal(f.g.renderState().physicalLifesteal.requests,0);assert.equal(f.g.renderState().magicalLifesteal.playerExtra54,0);
  }
});
test('ordinary extra arrow heals its magic companion; strengthened extras emit no magical packet',()=>{
  for(const strong of [false,true]){
    const f=arrowFixture({strong,volley:true}),side=f.enemy(2,4);f.target.pos=sourceToSimulation({x:-20,z:-14});const hits=observe(f.g);
    f.g.basicAttack(f.p,f.target);frame(f.g,200);f.g.houYiS1Casts=[];f.g.sellItem(0);finish(f.g);
    assert.ok(side.hp<10000);assert.deepEqual(hits.map(h=>h.combineId),strong?[]:[169031]);assert.equal(f.p.hp,1000+hits.reduce((n,h)=>n+h.amount,0));
  }
});
test('later purchases cannot add magic recovery to already released companion arrows',()=>{
  const f=arrowFixture({strong:true});f.g.sellItem(0);f.g.basicAttack(f.p,f.target);frame(f.g,201);f.g.buyItem('1217');finish(f.g);
  assert.equal(f.g.renderState().magicalLifesteal.requests,0);assert.equal(f.p.hp,1000);
});
test('magical and physical equipment recover only their matching damage types in a mixed volley',()=>{
  const f=arrowFixture({strong:true,volley:true});f.g.buyItem('1114');const magic=observe(f.g);f.g.basicAttack(f.p,f.target);finish(f.g);
  const d=f.g.renderState();assert.equal(d.physicalLifesteal.requests,3);assert.equal(d.magicalLifesteal.requests,3);assert.equal(magic.length,3);
  assert.equal(f.p.hp,1000+d.physicalLifesteal.appliedHealth+d.magicalLifesteal.appliedHealth);
});
test('magic page controls and skill recovery remain exact through replay and asynchronous rewind',async()=>{
  const s=duel();s.command('duel-s2');s.advance(60);s.command('duel-sell-magic-lifesteal');
  assert.equal(s.report().duel.equipment.magicalLifesteal.playerExtra54,0);assert.ok(s.report().duel.equipment.magicalLifesteal.appliedHealth>0);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  const replay=s.toReplay(),timeline=new SimulationTimeline(s),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};
  await timeline.seek(0,options);await timeline.seek(60,options);assert.deepEqual(timeline.session.toReplay(),replay);
});
