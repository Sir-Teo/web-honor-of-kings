import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,getEquipment,SimulationSession,SimulationTimeline}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{getEquipment}from'./items';export{SimulationSession}from'../tools/interaction/simulation-session';export{SimulationTimeline}from'../tools/interaction/simulation-runner';");
const frame=(g,ms=66)=>g.updateProjectiles(ms/1000,ms);
function fixture(hero='angela',armor=0){
  const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.gold=30000;p.hp=1000;
  const target=g.createUnit('hero','red',sourceToSimulation({x:-18.5,z:-20}),{heroId:hero==='arthur'?'angela':'arthur',hp:10000,maxHp:10000,armor});
  return{g,p,target};
}
function attack(f){f.g.basicAttack(f.p,f.target);for(let i=0;i<40;i++)frame(f.g);return f.g.renderState().physicalLifesteal;}
function buy(f,id='1114'){assert.equal(f.g.buyItem(id),true);}
function observe(g){
  const original=g.applyOrdinaryPhysicalLifesteal.bind(g),hits=[];
  g.applyOrdinaryPhysicalLifesteal=(...args)=>{const before=g.renderState().physicalLifesteal.requests;original(...args);const d=g.renderState().physicalLifesteal;if(d.requests>before)hits.push({...d.latest});};
  return hits;
}
test('all three ordinary heroes heal from integer post-armor physical damage and cap at maximum HP',()=>{
  for(const hero of ['arthur','angela','hou-yi']){
    const f=fixture(hero,500);buy(f);const before=f.p.hp,d=attack(f);
    assert.equal(d.requests,1,hero);assert.equal(d.latest.stageDamage,10000-f.target.hp);
    assert.equal(d.latest.amount,Math.trunc(d.latest.stageDamage*800/10000));assert.equal(f.p.hp,before+d.latest.amount);
    const full=fixture(hero);buy(full);full.p.hp=full.p.maxHp-1;attack(full);assert.equal(full.p.hp,full.p.maxHp);
  }
});
test('lifesteal uses damage left after shields and full overkill basis before target HP is written',()=>{
  for(const shield of [25,10000]){
    const f=fixture();buy(f);f.target.shield=shield;const d=attack(f);
    if(shield===10000){assert.equal(d.requests,0);assert.equal(f.p.hp,1000);assert.equal(f.target.hp,10000);}
    else {assert.equal(d.latest.stageDamage,10000-f.target.hp);assert.equal(d.latest.amount,Math.trunc(d.latest.stageDamage*.08));}
  }
  const f=fixture();buy(f);f.target.hp=1;const d=attack(f);
  assert.equal(f.target.dead,true);assert.ok(d.latest.stageDamage>1);assert.ok(d.latest.amount>0);assert.equal(f.p.hp,1000+d.latest.amount);
});
test('item transitions consume ingredients once, remove sold lifesteal and clamp stacked Property9',()=>{
  const f=fixture();buy(f);buy(f);assert.equal(f.g.renderState().physicalLifesteal.playerExtra54,1600);
  f.g.sellItem(0);assert.equal(f.g.renderState().physicalLifesteal.playerExtra54,800);buy(f,'1158');
  const sum=()=>f.p.inventory.reduce((n,id)=>n+getEquipment(id).native.raw.dwHealthSteal,0);
  assert.equal(f.g.renderState().physicalLifesteal.playerExtra54,sum());assert.deepEqual(f.p.inventory,['1158']);
  f.p.gold=0;assert.equal(f.g.buyItem('1114'),false);assert.equal(f.g.renderState().physicalLifesteal.playerExtra54,sum());
  f.p.gold=30000;for(let i=0;i<5;i++)buy(f,'1132');assert.ok(sum()>10000);assert.equal(f.g.captureOrdinaryLifesteal(f.p).rateRaw,10000);
  while(f.p.inventory.length)f.g.sellItem(0);assert.equal(f.g.captureOrdinaryLifesteal(f.p),undefined);assert.equal(f.g.renderState().physicalLifesteal.playerExtra54,0);
});
test('released ordinary arrows retain lifesteal after sale; later purchases do not alter their snapshot',()=>{
  for(const hero of ['angela','hou-yi'])for(const ownedAtRelease of [false,true]){
    const f=fixture(hero);if(ownedAtRelease)buy(f);f.g.basicAttack(f.p,f.target);
    for(let i=0;i<10&&!f.g.projectiles.length;i++)frame(f.g);
    assert.ok(f.g.projectiles.length);
    if(ownedAtRelease)f.g.sellItem(0);else buy(f);
    for(let i=0;i<40;i++)frame(f.g);
    assert.equal(f.g.renderState().physicalLifesteal.requests,ownedAtRelease?1:0);
  }
});
test('configured lane and jungle targets provide lifesteal; structures and unconfigured receivers do not',()=>{
  for(const hero of ['arthur','angela','hou-yi'])for(const kind of ['minion','jungle','tower']){
    const s=new SimulationSession({scenario:'hero-duel',hero,duelTarget:kind,seed:1,rank:1,spinTarget:'hero'});
    s.command('duel-buy-lifesteal');s.command('duel-player-low-health');s.command('duel-attack');s.advance(20);
    const d=s.game.renderState().physicalLifesteal;
    assert.equal(d.requests,kind==='tower'?0:1,hero+kind);
  }
  const f=fixture();buy(f);f.target.heroId=undefined;attack(f);assert.equal(f.p.hp,1000);
});
test('magical abilities and dead sources do not receive ordinary physical equipment recovery',()=>{
  const f=fixture();buy(f);f.g.castSkill(0);for(let i=0;i<40;i++)frame(f.g);assert.equal(f.p.hp,1000);
  const dead=fixture();buy(dead);dead.g.basicAttack(dead.p,dead.target);for(let i=0;i<10&&!dead.g.projectiles.length;i++)frame(dead.g);
  dead.p.dead=true;for(let i=0;i<40;i++)frame(dead.g);assert.equal(dead.p.hp,1000);assert.equal(dead.g.renderState().physicalLifesteal.requests,0);
});
test('charged physical base and skill bonus use their own selected lifesteal packets at the amount tick',()=>{
  const f=fixture('arthur');buy(f);f.p.attack+=99;const hits=observe(f.g);
  assert.equal(f.g.castSkill(0),true);f.g.basicAttack(f.p,f.target);frame(f.g);
  assert.deepEqual(hits.map(h=>h.combineId),[166101,166100]);
  for(const h of hits)assert.equal(h.amount,Math.trunc(h.stageDamage*.08));
  assert.equal(f.p.hp,1000+hits.reduce((n,h)=>n+h.amount,0));
});
test('strengthened, volley and extra arrows heal per physical packet with extra-arrow coefficient3000',()=>{
  for(const strong of [false,true]){
    const f=fixture('hou-yi');buy(f);f.p.attack=333;f.p.power=100;f.p.skillRanks[0]=3;f.g.preparedHeroAttackSpeedRaw=()=>0;
    f.g.enterHouYiVolley(f.p);if(strong)for(let i=0;i<3;i++)f.g.applyHouYiPassiveHit(f.p,'ordinary-main',16);
    const raw=f.g.movementRawPosition(f.p.pos);f.target.pos=sourceToSimulation({x:raw.x/1000,z:(raw.z+6000)/1000});
    const side=f.g.createUnit('hero','red',sourceToSimulation({x:(raw.x+2000)/1000,z:(raw.z+4000)/1000}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
    const hits=observe(f.g);f.g.basicAttack(f.p,f.target);frame(f.g,200);f.g.houYiS1Casts=[];f.g.sellItem(0);
    for(let i=0;i<35;i++)frame(f.g,33);
    assert.deepEqual(hits.map(h=>h.combineId),strong?[169050,169050,169050]:[169030]);
    assert.ok(side.hp<10000);
    for(const h of hits){assert.equal(h.coefficientRaw,3000);assert.equal(h.amount,Math.trunc(Math.trunc(h.stageDamage*.08)*.3));}
    assert.equal(f.p.hp,1000+hits.reduce((n,h)=>n+h.amount,0));
  }
  const f=fixture('hou-yi');buy(f);for(let i=0;i<3;i++)f.g.applyHouYiPassiveHit(f.p,'ordinary-main',16);
  const hits=observe(f.g);attack(f);assert.deepEqual(hits.map(h=>h.combineId),[169010,169012,169012]);
  assert.equal(f.p.hp,1000+hits.reduce((n,h)=>n+h.amount,0));
});
test('critical damage increases lifesteal before armor; each volley main physical packet heals separately',()=>{
  const f=fixture('angela',500);buy(f);buy(f,'1113');const previous=Math.random;Math.random=()=>0;
  try{attack(f);}finally{Math.random=previous;}
  const d=f.g.renderState();assert.equal(d.criticalHits.hits,1);assert.equal(d.physicalLifesteal.latest.stageDamage,10000-f.target.hp);
  assert.equal(d.physicalLifesteal.latest.amount,Math.trunc(d.physicalLifesteal.latest.stageDamage*.08));
  for(const strong of [false,true]){
    const v=fixture('hou-yi');buy(v);v.g.enterHouYiVolley(v.p);if(strong)for(let i=0;i<3;i++)v.g.applyHouYiPassiveHit(v.p,'ordinary-main',16);
    const raw=v.g.movementRawPosition(v.p.pos);v.target.pos=sourceToSimulation({x:(raw.x+6000)/1000,z:raw.z/1000});
    const hits=observe(v.g);v.g.basicAttack(v.p,v.target);frame(v.g,201);v.g.sellItem(0);for(let i=0;i<35;i++)frame(v.g,33);
    assert.deepEqual(hits.map(h=>h.combineId),strong?[169040,169042,169042]:[169020]);
    assert.equal(v.p.hp,1000+hits.reduce((n,h)=>n+h.amount,0));
  }
});

test('lab lifesteal purchase, health preparation, attacks and sale reproduce through replay and rewind',async()=>{
  const s=new SimulationSession({scenario:'hero-duel',hero:'angela',seed:1,rank:1,spinTarget:'hero'});
  s.command('duel-buy-lifesteal');s.command('duel-player-low-health');s.command('duel-hold-attack');s.advance(60);s.command('duel-hold-attack');s.command('duel-sell-lifesteal');
  assert.ok(s.report().duel.equipment.lifesteal.appliedHealth>0);assert.equal(s.report().duel.equipment.lifesteal.playerExtra54,0);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  const replay=s.toReplay(),timeline=new SimulationTimeline(s),options={signal:new AbortController().signal,now:()=>0,yieldControl:async()=>{}};
  await timeline.seek(0,options);await timeline.seek(60,options);assert.deepEqual(timeline.session.toReplay(),replay);
});
