import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game,sourceToSimulation,getHeroLevelBaseline}=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{getHeroLevelBaseline}from'./heroes';");
const frame=(g,ms=66)=>g.updateProjectiles(ms/1000,ms);
function fixture({strong=false,volley=false,hero='hou-yi'}={}){
  const g=new Game(hero),p=g.player;g.units=[p];p.pos=hero==='arthur'?sourceToSimulation({x:-20,z:-20}):{x:1000,y:800};
  p.gold=10000;p.attack=333;p.power=100;p.skillRanks[0]=3;g.preparedHeroAttackSpeedRaw=()=>0;
  g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
  if(strong)for(let i=0;i<3;i++)g.applyHouYiPassiveHit(p,'ordinary-main',16);
  if(volley)g.enterHouYiVolley(p);
  const raw=g.movementRawPosition(p.pos);
  const enemy=(dx,dz=0)=>g.createUnit('hero','red',sourceToSimulation({x:(raw.x+dx)/1000,z:(raw.z+dz)/1000}),
    {heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});
  const target=hero==='arthur'?enemy(1400):enemy(6000);
  return{g,p,target,enemy};
}
function controlledRolls(g,values=[0]){
  const original=g.ordinaryCriticalAmount.bind(g),rolls=[];
  g.ordinaryCriticalAmount=(...args)=>{
    const before=g.renderState().criticalHits.rolls,previous=Math.random;
    Math.random=()=>values[rolls.length%values.length];
    let result;try{result=original(...args);}finally{Math.random=previous;}
    const d=g.renderState().criticalHits;
    if(d.rolls>before)rolls.push({...d.latest});
    return result;
  };
  return rolls;
}
function finish(g){for(let i=0;i<35;i++)frame(g,33);}

test('Arthur charged physical base rolls equipment chance while the separate skill bonus stays unchanged',()=>{
  const q=fixture({hero:'arthur'});q.p.skillRanks[0]=1;q.p.attack=getHeroLevelBaseline('arthur',1).attack+99;
  assert.equal(q.g.buyItem('1113'),true);const rolls=controlledRolls(q.g);
  assert.equal(q.g.castSkill(0),true);q.g.basicAttack(q.p,q.target);frame(q.g);
  assert.equal(q.target.hp,10000-325-183);
  assert.deepEqual(rolls.map(r=>[r.combineId,r.before,r.after]),[[166100,99,183]]);
  assert.equal(q.g.renderState().arthurCharged.appliedBonusRequests,1);
  frame(q.g);assert.equal(rolls.length,1,'accepted primary does not roll again on later ticks');
});

test('a deferred charged base samples equipment at its positive amount tick',()=>{
  for(const buyAfterRequest of [true,false]){
    const q=fixture({hero:'arthur'});q.p.attack=getHeroLevelBaseline('arthur',1).attack+99;
    if(!buyAfterRequest)q.g.buyItem('1113');const rolls=controlledRolls(q.g);
    q.g.arthurPendingRootCommands.push({source:q.p.id,target:q.target.id,combineId:166100,route:'direct'});
    frame(q.g,0);assert.equal(q.target.hp,10000);assert.equal(rolls.length,0);
    if(buyAfterRequest)q.g.buyItem('1113');else q.g.sellItem(0);
    frame(q.g,1);assert.equal(q.target.hp,10000-(buyAfterRequest?183:99));
    assert.equal(rolls.length,buyAfterRequest?1:0);
  }
});

test('strengthened arrows roll independently for each physical packet and never scale the magical packet',()=>{
  const q=fixture({strong:true});q.target.magicArmor=600;q.g.buyItem('1113');const rolls=controlledRolls(q.g,[0,.08,0]);
  q.g.basicAttack(q.p,q.target);frame(q.g,201);frame(q.g,16);const shots=[...q.g.projectiles];finish(q.g);
  assert.deepEqual(rolls.map(r=>[r.combineId,r.critical,r.before,r.after]),[[169010,true,133,246],[169012,false,133,133],[169012,true,133,246]]);
  assert.equal(q.target.hp,10000-246-133-246-2-2-2);
  assert.ok(shots.every(p=>p.nativeHouYiImpactRequests[1].rawNormalAmount===4));
});

test('both volley main selections preserve separate physical critical and magical damage',()=>{
  for(const strong of [false,true]){
    const q=fixture({strong,volley:true});q.g.buyItem('1113');const rolls=controlledRolls(q.g);
    q.g.basicAttack(q.p,q.target);frame(q.g,201);const shots=[...q.g.projectiles];finish(q.g);
    assert.deepEqual(rolls.map(r=>r.combineId),strong?[169040,169042,169042]:[169020]);
    assert.equal(q.target.hp,strong?9133:9274);
    assert.ok(shots.every(p=>p.nativeHouYiImpactRequests[1].rawNormalAmount===(strong?3:7)));
  }
});

test('normal and strengthened extra arrows retain their own critical snapshots and packet counts',()=>{
  for(const strong of [false,true]){
    const q=fixture({strong,volley:true}),side=q.enemy(2000,4000);
    const raw=q.g.movementRawPosition(q.p.pos);q.target.pos=sourceToSimulation({x:raw.x/1000,z:(raw.z+6000)/1000});
    q.g.buyItem('1113');const rolls=controlledRolls(q.g);
    q.g.basicAttack(q.p,q.target);frame(q.g,200);q.g.houYiS1Casts=[];
    assert.equal(q.g.sellItem(0),true);finish(q.g);
    assert.deepEqual(rolls.map(r=>r.combineId),strong?[169050,169050,169050]:[169030]);
    assert.equal(side.hp,strong?9574:9639);assert.equal(q.target.hp,10000);
    assert.ok(rolls.every(r=>r.rateRaw===800));assert.equal(q.g.renderState().criticalHits.playerExtra54,0);
  }
});

test('strengthened fanout keeps release-time critical data through sale and source death before child birth',()=>{
  const q=fixture({strong:true});q.g.buyItem('1113');const rolls=controlledRolls(q.g);
  q.g.basicAttack(q.p,q.target);frame(q.g,201);assert.equal(q.g.houYiStrengthenedFanouts.length,1);
  q.g.sellItem(0);q.p.dead=true;frame(q.g,16);finish(q.g);
  assert.equal(rolls.length,3);assert.ok(rolls.every(r=>r.critical&&r.rateRaw===800));
  assert.equal(q.target.hp,10000-246*3-4*3);
});

test('buying after a strengthened release cannot add critical chance to already accepted children',()=>{
  const q=fixture({strong:true});const rolls=controlledRolls(q.g);
  q.g.basicAttack(q.p,q.target);frame(q.g,201);q.g.buyItem('1113');frame(q.g,16);finish(q.g);
  assert.equal(rolls.length,0);assert.equal(q.target.hp,10000-133*3-4*3);
});
