import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(hero='angela'){
 const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.skillRanks=[1,1,1];p.mana=p.maxMana=10000;p.gold=100000;
 const target=g.createUnit('hero','red',sourceToSimulation({x:-19,z:-20}),{heroId:'arthur',hp:50000,maxHp:50000});
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.jungleCamps.advanceTo=()=>[];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 return{g,p,target};
}
const inspect=f=>f.g.renderState().heroCooldowns.player;
const slot=(f,i=0)=>inspect(f).slots[i];
const cast=(f,i=0)=>f.g.castSkillFor(f.p,i,f.target.pos);
test('all six Game Q/E roots block duplicates while awaiting their first positive Action cooldown request',()=>{
 for(const hero of ['angela','arthur','hou-yi'])for(const index of [0,1]){
  const f=fixture(hero),before=f.p.mana;assert.equal(cast(f,index),true);const spent=f.p.mana;
  assert.ok(spent<=before);assert.equal(f.p.cooldowns[index],0);assert.equal(slot(f,index).ready,true);assert.equal(f.g.heroCooldownReady(f.p,index),false);
  assert.equal(cast(f,index),false);assert.equal(f.p.mana,spent);assert.equal(f.g.previewSkill(index),false);
  f.g.updateProjectiles(0,0);assert.equal(inspect(f).starts,0);
  f.g.advanceHeroCooldownActor(f.p,66);assert.equal(f.p.cooldowns[index],0);assert.equal(f.g.heroCooldownReady(f.p,index),false);
  f.g.updateProjectiles(.066,66);const started=slot(f,index);
  assert.ok(started.remainingMs>0);assert.equal(started.remainingMs,started.totalMs);assert.equal(started.remainingMs,started.cachedCalculatedMs);assert.equal(started.ready,false);assert.equal(inspect(f).starts,1);
  f.g.updateProjectiles(.066,66);assert.deepEqual(slot(f,index),started,'Action delta does not decrement the Actor cooldown');assert.equal(inspect(f).starts,1);
  f.g.advanceHeroCooldownActor(f.p,66);assert.equal(slot(f,index).remainingMs,started.remainingMs-66);assert.equal(slot(f,index).totalMs,started.totalMs);
 }
});
test('paired Game source phases start Q cooldown in Logic and decrement it only in the following Actor phase',()=>{
 const f=fixture();assert.equal(cast(f),true);assert.equal(f.g.updateNativeActors(66),false);
 assert.equal(f.g.updateNativeLogic(66),true);assert.deepEqual(slot(f),{remainingMs:5000,totalMs:5000,cachedCalculatedMs:5000,ready:false});
 assert.equal(f.g.updateNativeActors(66),true);assert.equal(f.p.cooldowns[0],4.934);
 f.g.updateNativeLogic(66);assert.equal(f.p.cooldowns[0],4.934);f.g.updateNativeActors(66);assert.equal(f.p.cooldowns[0],4.868);
});
test('Game integer expiry retains total/cache and respects zero remaining with readiness false',()=>{
 const f=fixture();cast(f);f.g.updateProjectiles(.001,1);f.g.advanceHeroCooldownActor(f.p,4999);
 assert.equal(slot(f).remainingMs,1);assert.equal(f.g.heroCooldownReady(f.p,0),false);
 f.g.advanceHeroCooldownActor(f.p,1);assert.deepEqual(slot(f),{remainingMs:0,totalMs:5000,cachedCalculatedMs:5000,ready:true});
 const manager=f.g.heroCooldowns.get(f.p);manager.installPreparedState(0,{remainingMs:0,totalMs:5000,cachedCalculatedMs:5000,ready:false},true);f.g.publishHeroCooldownView(f.p,manager);
 assert.equal(f.p.cooldowns[0],0);assert.equal(cast(f),false);f.g.advanceHeroCooldownActor(f.p,0);assert.equal(f.g.heroCooldownReady(f.p,0),true);
});
test('buy, sell and skill-rank changes synchronously refresh Game cache without retiming an active cooldown',()=>{
 const f=fixture();cast(f);f.g.updateProjectiles(.066,66);f.g.advanceHeroCooldownActor(f.p,66);const running=slot(f);
 assert.equal(f.g.buyItem('1214'),true);assert.deepEqual(slot(f),{...running,cachedCalculatedMs:4625});
 assert.equal(f.g.sellItem(0),true);assert.deepEqual(slot(f),running);
 f.p.level=2;f.p.skillPoints=1;assert.equal(f.g.upgradeSkill(0),true);assert.deepEqual(slot(f),{...running,cachedCalculatedMs:4800});
 f.g.updateProjectiles(.285,285); // Finish the independent Action-owned abort window.
 f.g.advanceHeroCooldownActor(f.p,4934);assert.equal(f.g.heroCooldownReady(f.p,0),true);assert.equal(cast(f),true);f.g.updateProjectiles(.001,1);
 assert.deepEqual(slot(f),{remainingMs:4800,totalMs:4800,cachedCalculatedMs:4800,ready:false});
});
test('recipe consumption emits each property19/cache transition before adding the result',()=>{
 const f=fixture();cast(f);f.g.updateProjectiles(.001,1);const running=slot(f);
 assert.equal(f.g.buyItem('1214'),true);assert.equal(f.g.buyItem('1317'),true);assert.deepEqual(f.g.getEquipmentQuote('1226').consumedIndices,[0,1]);
 assert.equal(f.g.buyItem('1226'),true);const transitions=f.g.renderState().heroCooldowns.equipmentProperty19.latest;
 assert.deepEqual(transitions,[{extra54:750,total:750,cachesMs:[4625,9250,23125]},{extra54:0,total:0,cachesMs:[5000,10000,25000]},{extra54:1500,total:1500,cachesMs:[4250,8500,21250]}]);
 assert.deepEqual(slot(f),{...running,cachedCalculatedMs:4250});assert.deepEqual(f.p.inventory,['1226']);
});
test('uncapped equipment accumulator survives cap and sale while pending CD uses its latest cache',()=>{
 const f=fixture();assert.equal(cast(f),true);
 for(let i=0;i<3;i++)assert.equal(f.g.buyItem('1423'),true);
 let property=f.g.renderState().heroCooldowns.equipmentProperty19.latest.at(-1);assert.equal(property.extra54,4500);assert.equal(property.total,4000);
 assert.equal(slot(f).cachedCalculatedMs,3000);assert.equal(slot(f).remainingMs,0);assert.equal(f.g.heroCooldownReady(f.p,0),false);
 assert.equal(f.g.sellItem(0),true);property=f.g.renderState().heroCooldowns.equipmentProperty19.latest.at(-1);assert.equal(property.extra54,3000);assert.equal(property.total,3000);
 f.g.updateProjectiles(.001,1);assert.equal(slot(f).remainingMs,3500);
});
test('pending owner loss cancels only the unstarted request; death does not refund a running browser cooldown',()=>{
 const f=fixture();cast(f);f.p.dead=true;f.g.updateProjectiles(.066,66);assert.equal(inspect(f).starts,0);assert.equal(inspect(f).cancelledPending,1);assert.equal(slot(f).remainingMs,0);
 f.p.dead=false;assert.equal(cast(f),true);f.g.updateProjectiles(.066,66);f.p.dead=true;f.g.advanceHeroCooldownActor(f.p,66);assert.equal(slot(f).remainingMs,4934);
 const g=fixture();cast(g);g.g.jungleActorLives.set(g.p,2);g.g.updateProjectiles(.066,66);assert.equal(inspect(g).starts,0);assert.equal(inspect(g).cancelledPending,1);
});

test('unchanged cooldown reads reuse presentation arrays while running transitions detach earlier values',()=>{
 const f=fixture(),idle=f.p.cooldowns,mirror=f.g.heroCooldownViews.get(f.p);
 for(let i=0;i<100;i++)assert.equal(f.g.heroCooldownReady(f.p,0),true);
 assert.equal(f.p.cooldowns,idle);assert.equal(f.g.heroCooldownViews.get(f.p),mirror);assert.notEqual(idle,mirror.seconds);
 cast(f);assert.equal(f.p.cooldowns,idle);assert.equal(f.g.heroCooldownReady(f.p,0),false);
 f.g.updateProjectiles(.066,66);const started=f.p.cooldowns;assert.notEqual(started,idle);assert.deepEqual(idle,[0,0,0]);assert.equal(started[0],5);
 for(let i=0;i<100;i++)assert.equal(f.g.heroCooldownReady(f.p,0),false);
 assert.equal(f.p.cooldowns,started);f.g.advanceHeroCooldownActor(f.p,66);
 assert.notEqual(f.p.cooldowns,started);assert.equal(started[0],5);assert.equal(f.p.cooldowns[0],4.934);assert.equal(f.g.heroCooldownViews.get(f.p),mirror);
});

test('fixture restoration normalizes seconds, detaches edited arrays and preserves independent native fields',()=>{
 const f=fixture();cast(f);f.g.updateProjectiles(.066,66);const before=slot(f),edited=f.p.cooldowns;
 edited[0]=1.2349;assert.equal(f.g.heroCooldownReady(f.p,0),false);
 assert.deepEqual(slot(f),{...before,remainingMs:1234});assert.equal(f.p.cooldowns[0],1.234);assert.notEqual(f.p.cooldowns,edited);
 edited[0]=7;assert.equal(f.p.cooldowns[0],1.234);assert.equal(slot(f).remainingMs,1234);
 const exact=f.p.cooldowns;exact[0]=2;f.g.heroCooldownReady(f.p,0);assert.notEqual(f.p.cooldowns,exact,'even an exact integer-ms edit is detached');
 assert.deepEqual(slot(f),{...before,remainingMs:2000});
 const replacement=[...f.p.cooldowns];f.p.cooldowns=replacement;f.g.heroCooldownReady(f.p,0);
 assert.notEqual(f.p.cooldowns,replacement,'an equal-valued replacement is also detached');replacement[0]=8;
 assert.equal(f.p.cooldowns[0],2);assert.equal(slot(f).remainingMs,2000);
 for(const invalid of [-1,NaN,Infinity]){
  const valid=[...f.p.cooldowns];f.p.cooldowns[0]=invalid;assert.throws(()=>f.g.heroCooldownReady(f.p,0),RangeError);f.p.cooldowns=valid;
 }
});
