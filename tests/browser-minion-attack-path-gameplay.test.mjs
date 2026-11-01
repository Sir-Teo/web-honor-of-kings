import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileSimulation,withSeed} from '../scripts/simulation.mjs';
const m=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export{NATIVE_WAVE_UNITS}from'./native-wave-profile';export{nativeMinionStats}from'./native-minion-stats';");
const point=(x=0,z=0)=>m.sourceToSimulation({x:-20+x/1000,z:-20+z/1000});
function fixture(key='166000:1'){
 const g=new m.Game('arthur'),target=g.player,base=g.units.find(u=>u.kind==='base'&&u.team==='blue');target.pos=point(5000);target.hp=target.maxHp=10000;target.armor=0;g.units=[target];
 const row=m.NATIVE_WAVE_UNITS[key],stats=m.nativeMinionStats(key,0),source=g.createUnit('minion','red',point(),{
  nativeUnitKey:key,nativeConfigId:row.cfgId,nativeTemplate:row.templateId,hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,
  speed:stats.speedRaw,attackTimer:0,pathIndex:0,ranged:row.soldierTypeEnum!=='RES_SOLDIER_TYPE_MELEE'});
 const bot=g.updateBot.bind(g);g.updateBot=(u,dt,ms)=>{if(u===source)bot(u,dt,ms);};
 g.updatePlayer=g.updateStructure=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 // Hold physical movement to exercise long Running tasks. Requests and their
 // destinations remain real; source route arithmetic is not replaced.
 g.moveUniform=()=>{};
 let frame=0;const to=n=>withSeed(42,()=>{while(frame<n){g.updateNativeLogic(66);g.updateNativeActors(66);frame++;}});
 const treeTo=n=>{while((g.normalMinionBots.get(source)?.brain.inspect().clock.currentD8??0)<n)to(frame+1);};
 return{g,source,target,base,to,treeTo,bot:()=>g.normalMinionBots.get(source),view:()=>g.renderState().minionAttacks};
}
test('real Game priority pass replaces a nearer hero with a farther lane minion on the sixth admitted visit',()=>{
 const f=fixture(),minion=f.g.createUnit('minion','blue',point(6000),{nativeUnitKey:'166000:1',hp:10000,maxHp:10000});
 f.treeTo(3);assert.equal(f.bot().brain.targetId,0);f.treeTo(4);assert.equal(f.bot().brain.targetId,f.target.id);assert.equal(f.bot().brain.inspect().chooseTargetCount,1);
 f.treeTo(23);assert.equal(f.bot().brain.targetId,f.target.id);f.treeTo(24);assert.equal(f.bot().brain.targetId,minion.id);assert.equal(f.bot().lastFrame,47);
 assert.equal(f.bot().brain.inspect().chooseTargetCount,0);assert.equal(f.bot().brain.inspect().pursueTime,0);assert.equal(f.view().accepted,0);
 assert.deepEqual(f.bot().destination,minion.pos);
});
test('a preempted wizard wait keeps its released projectile victim while a new root owns the replacement minion',()=>{
 const f=fixture('166001:1');f.target.pos=point(6000);f.to(36);assert.equal(f.view().releases,2);const heroHp=f.target.hp;
 f.target.pos=point(12000);const minion=f.g.createUnit('minion','blue',point(2000),{nativeUnitKey:'166000:1',hp:10000,maxHp:10000,armor:0});
 f.to(47);assert.equal(f.bot().brain.targetId,minion.id);assert.equal(f.view().roots[0].targetId,f.target.id);
 f.to(49);assert.equal(f.view().roots[0].targetId,minion.id);
 assert.ok(f.g.projectiles.some(p=>p.nativeMinion?.targetId===f.target.id));assert.equal(f.view().cancelledRoots,0);
 f.to(80);assert.ok(f.target.hp<heroHp);assert.ok(minion.hp<minion.maxHp);assert.equal(f.view().cancelledRoots,0);
});
test('ordinary admission keeps an in-reach organ across completion at its actual excluded fresh sight boundary',()=>{
 const f=fixture('166001:1'),target=f.base;target.pos=point(6000);f.g.units=[f.source,target];let queries=0;const nearest=f.g.nearestNormalMinionEnemy.bind(f.g);
 f.g.nearestNormalMinionEnemy=(...args)=>{queries++;return nearest(...args);};f.treeTo(4);
 const sight=f.bot().brain.searchRange;assert.equal(sight,8500);assert.ok(f.g.basicSearchRangeRaw(f.source)+f.g.arthurBasicSphereConfig(target).browserRadiusRaw>=sight);
 target.pos=point(sight);assert.equal(nearest(f.source,sight),undefined);f.to(65);assert.ok(f.view().accepted>1);assert.equal(queries,1);
 assert.equal(f.bot().brain.targetId,target.id);assert.equal(f.view().roots[0].targetId,target.id);
});
test('hero pursuit expires after30 running passes and the abandoned actor is excluded from reacquisition',()=>{
 const f=fixture();f.treeTo(34);assert.equal(f.bot().brain.inspect().pursueTime,30);assert.equal(f.bot().brain.targetId,f.target.id);
 f.treeTo(35);assert.equal(f.bot().brain.targetId,0);assert.equal(f.bot().brain.inspect().abandonTargetId,f.target.id);assert.equal(f.bot().destination,undefined);
 f.treeTo(60);assert.equal(f.bot().brain.targetId,0);assert.equal(f.view().accepted,0);
 const minion=f.g.createUnit('minion','blue',point(5000),{nativeUnitKey:'166000:1',hp:10000,maxHp:10000});f.treeTo(64);
 assert.equal(f.bot().brain.targetId,minion.id);assert.equal(f.bot().brain.inspect().abandonTargetId,0);
});
test('hero route leash starts after16 pursuit passes and uses the floor-distance boundary',()=>{
 const f=fixture();f.source.pos=point(10000);f.target.pos=point(15000);f.source.routePoints=[point(),point(20000)];f.source.pathIndex=1;
 f.treeTo(20);assert.equal(f.bot().brain.inspect().pursueTime,16);
 f.source.pos=point(10000,10001);f.target.pos=point(15000,10001);f.treeTo(21);
 assert.equal(f.bot().brain.targetId,0);assert.equal(f.bot().brain.inspect().abandonTargetId,f.target.id);assert.equal(f.bot().destination,undefined);
 f.treeTo(24);assert.deepEqual(f.bot().destination,point(20000));assert.equal(f.bot().destinationTargetId,0);
 for(const [z,kept]of [[141,true],[142,false]]){
  const q=fixture();q.source.pos=point(10000,z);q.target.pos=point(15000,z);q.source.routePoints=[point()];q.treeTo(4);
  assert.equal(q.bot().brain.targetId,kept?q.target.id:0);assert.equal(q.bot().brain.inspect().abandonTargetId,kept?0:q.target.id);
 }
});
test('route-distance admission uses the current waypoint after both ordered advancement stages',()=>{
 const f=fixture();f.source.pos=point(10000,200);f.target.pos=point(15000,200);
 f.source.routePoints=[point(),point(10000),point(10000,10000)];f.source.pathIndex=0;f.treeTo(4);
 assert.equal(f.source.pathIndex,2);assert.equal(f.bot().brain.targetId,f.target.id);assert.equal(f.bot().brain.approachingTargetId,f.target.id);
});
test('organ and lane targets reset the30-pass counter without the hero abandonment rule',()=>{
 for(const kind of ['minion','tower']){
  const f=fixture();f.target.pos=point(30000);const target=f.g.createUnit(kind,'blue',point(5000),{nativeUnitKey:kind==='minion'?'166000:1':undefined,nativeConfigId:kind==='tower'?1693:166000,hp:10000,maxHp:10000});
  f.treeTo(100);assert.equal(f.bot().brain.targetId,target.id);assert.equal(f.bot().brain.inspect().abandonTargetId,0);assert.equal(f.view().accepted,0);
 }
});
test('persistent route orders advance between gated tree visits without consuming a waypoint each Actor frame',()=>{
 const f=fixture();f.target.pos=point(30000);f.source.routePoints=[point(),point(10000),point(20000)];f.source.lane='top';
 const move=m.Game.prototype.moveUniform;f.g.moveUniform=(...args)=>move.apply(f.g,args);f.to(6);assert.deepEqual(f.source.pos,point());assert.equal(f.source.pathIndex,0);
 f.to(7);const start={...f.source.pos};assert.equal(f.source.pathIndex,1);f.to(8);assert.notDeepEqual(f.source.pos,start);assert.equal(f.source.pathIndex,1);
 assert.equal(f.bot().brain.inspect().clock.lastE4,4);
});
test('Game replacement agrees with original query/wrapper fixtures in its represented ordinary candidate domain',async()=>{
 const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/targets.json','utf8')),cfg=[1693,1696,1697,1698,1699,16100,16101];let checked=0;
 for(const f of proof.fixtures){
  if(f.method!=='replacement'||f.controllerKind!==1||f.candidates.some(c=>c.actorType===4))continue;
  const q=fixture();q.source.id=1;q.source.nativeAttackRouteId=f.attackLine;q.g.units=[q.source];
  const current=f.current??{id:99,actorType:0};
  if(current.id&&current.present!==false&&current.valid!==false){const kind=current.actorType===1?'minion':current.actorType===2?'tower':'hero';
   const unit=q.g.createUnit(kind,'red',point(30000),{heroId:kind==='hero'?'arthur':undefined});unit.id=current.id;
  }
  for(const c of f.candidates){
   if(c.attackable===false||c.receiver===false)continue; // Declared source producers, not Game visibility/component proof.
   const kind=c.actorType===1?(c.monsterType===2?'monster':'minion'):c.actorType===2?'tower':'hero';
   const unit=q.g.createUnit(kind,(c.camp??2)===1?'red':'blue',point(c.dx??0,c.dz??0),{heroId:kind==='hero'?'arthur':undefined,nativeConfigId:kind==='tower'?cfg[c.attackLine??0]:undefined});unit.id=c.id;
  }
  assert.equal(q.g.replacementNormalMinionTarget(q.source,current.id,f.radius),f.current?f.selected:f.selected||current.id,JSON.stringify(f));checked++;
 }
 assert.ok(checked>=270,checked);
});
