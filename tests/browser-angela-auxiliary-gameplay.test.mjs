import test from 'node:test';import assert from 'node:assert/strict';import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(){const g=new Game('angela'),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:0,z:0});p.skillRanks=[1,1,1];p.gold=100000;
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.advanceHeroRegeneration=()=>{};g.advanceManaRegeneration=()=>{};g.deliverArthurPassive=()=>{};g.jungleCamps.advanceTo=()=>[];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 const spawn=(kind='hero',options={})=>g.createUnit(kind,kind==='monster'?'neutral':'red',sourceToSimulation({x:.5,z:0}),{heroId:kind==='hero'?'arthur':undefined,hp:50000,maxHp:50000,magicArmor:0,spawn:sourceToSimulation({x:50,z:50}),...options});
 const area=()=>{g.cinderPool({pos:{...p.pos},source:p.id,team:'blue',damage:100,damageType:1,color:'#f00'},undefined,{x:1000,y:0,z:0});return g.areas[0];};
 return{g,p,spawn,area,view:()=>g.renderState().angelaAuxiliary,action:ms=>g.advanceActions(ms/1000,ms,false)};
}
test('S1 same-component secondary queues once and cannot enter during the creating projectile/area pass',()=>{
 const f=fixture(),target=f.spawn();f.g.fireProjectile(f.p,target.pos,100,{kind:'skill',effect:'scorching-barrage',pos:{...target.pos},velocity:{x:0,y:0}});
 f.action(66);assert.equal(f.view().s1Requests,1);assert.equal(f.view().children[0].entered,false);assert.deepEqual(target.auxiliaryBurns,{});assert.equal(target.burns[f.p.id].count,1);
 const hp=target.hp,applications=f.g.renderState().angelaMovement.player.applications;f.action(0);assert.deepEqual(target.auxiliaryBurns,{});f.action(1);
 assert.deepEqual(target.auxiliaryBurns[f.p.id],{count:1,elapsedMs:0});assert.equal(target.hp,hp);assert.equal(target.burns[f.p.id].count,1);assert.equal(f.g.renderState().angelaMovement.player.applications,applications);
});
test('S1 ordinary lane hit pierces without secondary; accepted hero gets exactly its own auxiliary',()=>{
 const f=fixture(),lane=f.spawn('minion',{nativeUnitKey:'166003:1'}),hero=f.spawn();f.g.fireProjectile(f.p,hero.pos,100,{kind:'skill',effect:'scorching-barrage',pos:{...hero.pos},velocity:{x:0,y:0}});
 f.action(66);assert.equal(lane.burns[f.p.id].count,1);assert.equal(hero.burns[f.p.id].count,1);assert.equal(f.view().s1Requests,1);f.action(1);
 assert.deepEqual(lane.auxiliaryBurns,{});assert.equal(hero.auxiliaryBurns[f.p.id].count,1);
});
test('S2 fresh zero waits, separate damage/auxiliary components use independent mode0 budget32 selections',()=>{
 const f=fixture(),targets=Array.from({length:65},()=>f.spawn()),a=f.area();let samples=0;f.g.angelaQueryRangeSample=()=>samples++===0?64:32;
 f.g.updateAreas(0,0);assert.equal(f.view().poolDamageQueries,0);f.g.updateAreas(.001,1);
 assert.equal(samples,2);assert.equal(f.view().poolDamageDispatches,32);assert.equal(f.view().s2Requests,32);
 const state=a.nativePool.query.inspect();assert.deepEqual(state.tracks[0].accepted.map(v=>v.actorId),[targets[64].id,...targets.slice(0,31).map(t=>t.id)]);assert.deepEqual(state.tracks[1].accepted.map(v=>v.actorId),targets.slice(32,64).map(t=>t.id));
 assert.ok(targets.every(t=>Object.keys(t.auxiliaryBurns).length===0));f.g.updateProjectiles(.001,1);
 assert.ok(targets.slice(32,64).every(t=>t.hp===50000&&!t.burns[f.p.id]&&t.auxiliaryBurns[f.p.id].count===1));
 assert.equal(f.g.renderState().angelaMovement.player.applications,32,'auxiliary-only entries do not create movement stacks');
});
test('S2 repeat-rejected selected records do not refill with any of33 unselected candidates',()=>{
 const f=fixture(),targets=Array.from({length:65},()=>f.spawn());f.g.angelaQueryRangeSample=()=>0;f.area();f.g.updateAreas(.001,1);f.g.updateAreas(2,2000);
 assert.equal(f.view().poolDamageDispatches,64);const hp=targets.map(t=>t.hp);f.g.updateAreas(0,0);assert.deepEqual(targets.map(t=>t.hp),hp);assert.equal(f.view().poolDamageDispatches,64);assert.equal(f.view().s2Requests,64);
 assert.ok(targets.slice(32).every(t=>t.hp===50000));
});
test('all ordinary native ActorType1 lane/jungle targets are excluded from S2 and R auxiliary, while damage still hits',()=>{
 for(const skill of ['pool','beam']){
  const f=fixture(),hero=f.spawn(),lane=f.spawn('minion',{nativeUnitKey:'166003:1'}),jungle=f.spawn('monster',{nativeJungleKey:'266008:1'}),organ=f.spawn('tower');
  if(skill==='pool'){f.area();f.g.updateAreas(.001,1);}else{f.g.skillEffect(f.p,'blazing-brilliance',hero.pos,100);f.g.updateProjectiles(.3,300);f.g.updateAreas(.3,300);}
  assert.ok([hero,lane,jungle].every(t=>t.hp<50000));assert.equal(organ.hp,50000);assert.equal(f.view().requests,1);f.g.updateProjectiles(.001,1);
  assert.equal(hero.auxiliaryBurns[f.p.id].count,1);for(const t of [lane,jungle,organ])assert.deepEqual(t.auxiliaryBurns,{});
 }
});
test('coexisting S1/S2/R auxiliary requests retain separate origins and survive source-area cleanup',()=>{
 const f=fixture(),target=f.spawn();for(const producer of ['s1','s2','r'])f.g.requestAngelaAuxiliary(f.p,target,producer);f.g.areas=[];
 const ally=f.g.createUnit('hero','blue',sourceToSimulation({x:1,z:0}),{heroId:'angela'});f.g.requestAngelaAuxiliary(ally,target,'s1');f.g.updateProjectiles(.001,1);
 assert.equal(target.auxiliaryBurns[f.p.id].count,3);assert.equal(target.auxiliaryBurns[ally.id].count,1);assert.deepEqual(target.burns,{});assert.equal(target.hp,50000);assert.equal(f.view().entries,4);
});
