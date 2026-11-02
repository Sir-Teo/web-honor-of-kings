import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,getEquipment}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{getEquipment}from'./items';");
function fixture(hero='angela',armor=0){
  const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.gold=30000;
  const target=g.createUnit('hero','red',sourceToSimulation({x:-18.5,z:-20}),{heroId:hero==='arthur'?'angela':'arthur',hp:10000,maxHp:10000,armor});
  return{g,p,target,frame:()=>g.updateProjectiles(.066,66)};
}
function random(value,run){const previous=Math.random;Math.random=()=>value;try{return run();}finally{Math.random=previous;}}
function attack(f,value){return random(value,()=>{f.g.basicAttack(f.p,f.target);for(let i=0;i<40;i++)f.frame();return 10000-f.target.hp;});}
test('all three ordinary hero basics use strict equipment critical chance and source85% additional damage',()=>{
  for(const hero of ['arthur','angela','hou-yi']){
    const normal=fixture(hero),hit=fixture(hero),boundary=fixture(hero);
    for(const f of [hit,boundary])assert.equal(f.g.buyItem('1113'),true);
    const base=attack(normal,0),boosted=attack(hit,.0799),miss=attack(boundary,.08);
    assert.equal(boosted,Math.trunc(base*18500/10000));assert.equal(miss,base);
    assert.equal(hit.g.renderState().criticalHits.hits,1);assert.equal(boundary.g.renderState().criticalHits.hits,0);
    assert.equal(normal.g.renderState().criticalHits.rolls,0);
  }
});
test('critical scales the integer physical amount before armor and existing shields',()=>{
  const plain=fixture('angela',500),critical=fixture('angela',500);critical.target.shield=25;
  assert.equal(critical.g.buyItem('1113'),true);attack(plain,.08);attack(critical,0);
  const d=critical.g.renderState().criticalHits.latest;
  assert.equal(d.after,Math.trunc(d.before*18500/10000));
  const reduction=Math.trunc(500*10000/1100);
  assert.equal(10000-critical.target.hp,Math.trunc(d.after*(10000-reduction)/10000)-25);
  assert.equal(critical.target.shield,0);
});
test('item instances, ingredient consumption, rejected purchases and sale update critical extra54 once',()=>{
  const f=fixture();assert.equal(f.g.buyItem('1113'),true);assert.equal(f.g.buyItem('1113'),true);
  assert.equal(f.g.renderState().criticalHits.playerExtra54,1600);
  assert.equal(f.g.sellItem(0),true);assert.equal(f.g.renderState().criticalHits.playerExtra54,800);
  assert.equal(f.g.buyItem('1133'),true);
  const sum=()=>f.p.inventory.reduce((n,id)=>n+getEquipment(id).native.raw.dwCriticalHit,0);
  assert.equal(f.g.renderState().criticalHits.playerExtra54,sum());
  const before=sum();f.p.gold=0;assert.equal(f.g.buyItem('1113'),false);assert.equal(f.g.renderState().criticalHits.playerExtra54,before);
  while(f.p.inventory.length)assert.equal(f.g.sellItem(0),true);
  assert.equal(f.g.captureOrdinaryCritical(f.p),undefined);assert.equal(f.g.renderState().criticalHits.playerExtra54,0);
});
test('a released ranged attack retains its prepared critical equipment snapshot after sale',()=>{
  for(const hero of ['angela','hou-yi']){
    const f=fixture(hero);f.g.buyItem('1113');
    random(0,()=>{
      f.g.basicAttack(f.p,f.target);
      for(let i=0;i<10&&!f.g.projectiles.some(p=>p.nativeCritical);i++)f.frame();
      assert.ok(f.g.projectiles.some(p=>p.nativeCritical?.rateRaw===800));
      f.g.sellItem(0);assert.equal(f.g.captureOrdinaryCritical(f.p),undefined);
      for(let i=0;i<40;i++)f.frame();
    });
    assert.equal(f.g.renderState().criticalHits.hits,1);
  }
});
test('ordinary critical bridge leaves unconfigured targets and unrelated skill damage outside this admitted subset',()=>{
  const f=fixture();f.g.buyItem('1113');f.target.heroId=undefined;
  const damage=attack(f,0);assert.ok(damage>0);assert.equal(f.g.renderState().criticalHits.rolls,0);
  const s=fixture();s.g.buyItem('1113');s.g.castSkill(0);random(0,()=>{for(let i=0;i<40;i++)s.frame();});
  assert.equal(s.g.renderState().criticalHits.rolls,0);
});
