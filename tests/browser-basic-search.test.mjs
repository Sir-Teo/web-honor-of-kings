import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const display=p=>sourceToSimulation({x:p.x/1000,z:p.z/1000});
function fixture(hero='hou-yi'){const g=new Game(hero);g.units=[g.player];g.player.pos={x:1000,y:800};g.player.attackTimer=0;g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};return g;}
function enemy(g,offset,options={}){const p=g.movementRawPosition(g.player.pos);return g.createUnit('hero','red',display({x:p.x+offset.x,z:p.z+offset.z}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,...options});}
const attack=g=>{g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:true});g.updatePlayer(0,0);};
test('ordinary search includes exact native center boundary and rejects one raw unit outside on either axis',()=>{
 for(const[hero,range]of[['angela',6500],['arthur',2800],['hou-yi',8250]])for(const axis of['x','z'])for(const delta of[0,1]){
  const g=fixture(hero),u=enemy(g,{x:axis==='x'?range+delta:0,z:axis==='z'?range+delta:0},{radius:99999,nativeElevation:99});const sequence=g.player.animationSequence;attack(g);
  assert.equal(g.player.animationSequence>sequence,delta===0,JSON.stringify({hero,axis,delta}));assert.equal(g.basicSearchContains(g.player,u),delta===0);
 }
});
test('range remains source-metric during diagonal searches and candidate ranking ignores proxy radius',()=>{
 const g=fixture(),near=enemy(g,{x:7000,z:0},{radius:1}),far=enemy(g,{x:8000,z:0},{radius:99999});attack(g);assert.equal(g.ordinaryBasicCasts[0].target,near.id);assert.equal(g.nearestBasicEnemy(g.player).id,near.id);
 const q=fixture('angela'),inside=enemy(q,{x:3900,z:5200}),outside=enemy(q,{x:3901,z:5200},{radius:99999});assert.equal(q.basicSearchContains(q.player,inside),true);assert.equal(q.basicSearchContains(q.player,outside),false);
 assert.ok(far.radius>near.radius);
});
test('actual ordinary cycle replacement selects each positively bound range row',()=>{
 for(const[hero,ids,range]of[['angela',[14200,14201,14202],6500],['arthur',[16600,16601],2800],['hou-yi',[16900,16901],8250]]){
  const g=fixture(hero),u=enemy(g,{x:1000,z:0});for(const id of ids){assert.equal(g.basicSearchRangeRaw(g.player),range);g.basicAttack(g.player,u);assert.equal(g.player.animationName,'Atk'+(id%100+1));}
 }
});
test('Arthur current browser charged slot uses6000 search, separately from2800 ordinary search and dash admission',()=>{
 const g=fixture('arthur'),inside=enemy(g,{x:6000,z:0}),outside=enemy(g,{x:6001,z:0},{radius:99999});assert.equal(g.basicSearchContains(g.player,inside),false);
 g.player.charge=3;assert.equal(g.basicSearchRangeRaw(g.player),6000);assert.equal(g.basicSearchContains(g.player,inside),true);assert.equal(g.basicSearchContains(g.player,outside),false);
 assert.deepEqual(g.player.pos,{x:1000,y:800},'search itself has no dash or attack side effect');
});
test('player target-mode filtering is applied inside eligible search candidates',()=>{
 const g=fixture(),u=enemy(g,{x:1000,z:0}),p=g.movementRawPosition(g.player.pos);const tower=g.createUnit('tower','red',display({x:p.x+3000,z:p.z}),{hp:10000,maxHp:10000});
 g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:true,targetMode:'structure'});g.updatePlayer(0,0);assert.equal(g.ordinaryBasicCasts[0].target,tower.id);assert.equal(u.hp,10000);
});
test('known lane search rows supersede legacy range and bots continue closing until they can acquire',()=>{
 const g=fixture('arthur'),p=g.movementRawPosition(g.player.pos),minion=g.createUnit('minion','blue',{...g.player.pos},{nativeUnitKey:'166000:1',range:99999,speed:3000,attackTimer:0,ranged:false,attack:100});
 const u=enemy(g,{x:4000,z:0}),before={...minion.pos};assert.equal(g.basicSearchRangeRaw(minion),1500);
 for(let i=0;i<3;i++)g.updateBot(minion,0,0,true);assert.deepEqual(minion.pos,before);g.updateBot(minion,.033,33,true);
 assert.ok(minion.pos.x>before.x);assert.equal(u.hp,10000);minion.pos=display({x:p.x+2500,z:p.z});g.updateBot(minion,0,0,true);assert.equal(u.hp,10000);assert.equal(g.renderState().minionAttacks.accepted,1);
 for(let i=0;i<9;i++)g.updateProjectiles(.066,66);assert.equal(u.hp,9900);
 assert.equal(g.basicSearchRangeRaw(g.createUnit('minion','blue',{...g.player.pos},{nativeUnitKey:'unresolved',range:55})),undefined);
});
test('paused update does not acquire targets or advance attack commands',()=>{
 const g=fixture();enemy(g,{x:1000,z:0});g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:true});g.paused=true;g.update(.04);assert.equal(g.ordinaryBasicCasts.length,0);
});
