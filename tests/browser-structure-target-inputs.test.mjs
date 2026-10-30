import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:structure-target-inputs\n').toString('base64'));
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
function fixture(hero,kind){const g=new Game(hero),t=g.units.find(u=>u.kind===kind&&u.team==='red');g.units=[g.player,t];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.preparedHeroAttackSpeedRaw=()=>0;const p=g.movementRawPosition(t.pos);g.player.pos=sourceToSimulation({x:(p.x-6000)/1000,z:p.z/1000});t.radius=99999;return{g,t,p};}
test('all20placed structures resolve exact source destination inputs through their cfgID',()=>{
 const g=new Game('angela'),structures=g.units.filter(u=>u.kind==='tower'||u.kind==='base');assert.equal(structures.length,20);
 for(const t of structures)assert.deepEqual(g.basicTargetInputs(t),t.kind==='tower'?{collisionSizeXRaw:450,bulletHeightRaw:1140}:{collisionSizeXRaw:2400,bulletHeightRaw:400});
 const unknown=g.createUnit('tower','red',{x:1000,y:800},{nativeConfigId:999});assert.equal(g.basicTargetInputs(unknown),undefined);assert.equal(g.basicTargetInputs(g.createUnit('monster','neutral',{x:1000,y:800})),undefined);
});
test('ordinary Angela/HouYi flights use native tower/crystal surface and height instead of flatproxy',()=>{
 for(const hero of['angela','hou-yi'])for(const kind of['tower','base']){
  const{g,t,p}=fixture(hero,kind);g.basicAttack(g.player,t);frame(g,201);const shot=g.projectiles[0];frame(g,0);assert.ok(shot.nativeBasicPending);frame(g,500);
  const size=kind==='tower'?450:2400,height=kind==='tower'?1140:400;assert.equal(shot.nativeBasic.destinationPolicy,'source-adjusted');assert.equal(shot.nativeBasic.positionRaw.x,p.x-size);assert.equal(shot.nativeBasic.positionRaw.z,p.z);assert.equal(shot.nativeBasic.positionRaw.y,Math.round(t.nativeElevation*1000)+height);assert.equal(shot.nativeBasic.hitConsumed,true);
 }
});
test('unbuffed strengthened attacks against known structures use nested sourcechildren and resolvedsurface',()=>{
 for(const kind of['tower','base']){
  const{g,t,p}=fixture('hou-yi',kind);for(let i=0;i<3;i++)g.applyHouYiPassiveHit(g.player,'ordinary-main',16);g.basicAttack(g.player,t);assert.equal(g.projectiles.length,0);assert.equal(g.houYiStrengthenedCasts.length,1);
  frame(g,201);frame(g,16);const shots=[...g.projectiles];assert.equal(shots.length,3);for(let i=0;i<14;i++)frame(g,66);
  const size=kind==='tower'?450:2400,height=kind==='tower'?1140:400;
  for(const shot of shots){const point=shot.nativeHouYiStrengthened.positionRaw;assert.equal(shot.nativeHouYiStrengthened.hitConsumed,true);assert.ok(Math.abs(Math.hypot(point.x-p.x,point.z-p.z)-size)<3);assert.equal(point.y,Math.round(t.nativeElevation*1000)+height);assert.equal(shot.nativeHouYiImpactRequests[1].combineId,169011);}
 }
});
test('world elevation and configuredheight remain independent and do not inherit simulationradius',()=>{
 const{g,t,p}=fixture('angela','tower');t.nativeElevation=7;g.basicAttack(g.player,t);frame(g,201);const shot=g.projectiles[0];frame(g,600);assert.equal(shot.nativeBasic.positionRaw.y,8140);assert.equal(shot.nativeBasic.positionRaw.x,p.x-450);
});
