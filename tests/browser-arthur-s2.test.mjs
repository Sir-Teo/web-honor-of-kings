import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const display=p=>sourceToSimulation({x:p.x/1000,z:p.z/1000});
function fixture(){const g=new Game('arthur');g.units=[g.player];g.player.pos={x:1000,y:800};g.player.attack=100;g.player.skillRanks[1]=1;g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};return g;}
function target(g,x=500,options={}){const p=g.movementRawPosition(g.player.pos);return g.createUnit('hero','red',display({...p,x:p.x+x}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,...options});}
function cast(g){g.skillEffect(g.player,'whirling-strike',g.player.pos,99999);return g.areas[0];}
test('spin uses physical source baseline and separate per-target strict900ms admission',()=>{
 const g=fixture(),u=target(g),area=cast(g);g.updateAreas(0,0);assert.equal(u.hp,9775);assert.equal(area.nativeSpin.radiusWorld,3.5);
 g.updateAreas(.9,900);assert.equal(u.hp,9775,'exact900 rejects despite an eligible100ms query');
 g.player.attack=260;g.player.skillRanks[1]=3;g.updateAreas(.001,1);assert.equal(u.hp,9386,'145+36+trunc260*.8=389; no half multiplier');
 g.updateAreas(0,0);assert.equal(u.hp,9386,'query backlog cannot bypass per-target history');
 assert.deepEqual(area.nativeSpin.history.get(u.id),{acceptedCount:2,lastAcceptedRelativeMs:901});
});
test('spin applies native integer physical mitigation rather than magical or fractional output',()=>{
 const g=fixture(),u=target(g,500,{armor:600,magicArmor:0});cast(g);g.updateAreas(0,0);assert.equal(u.hp,9888);
 g.player.attack=260;g.player.skillRanks[1]=3;g.updateAreas(.901,901);assert.equal(u.hp,9694);
});
test('spin uses full3D configured sphere tangency and source target-centerY',()=>{
 for(const[x,options,hit]of[[3900,{},true],[3901,{},false],[3894,{heroId:'arthur'},true],[3895,{heroId:'arthur'},false],[0,{nativeElevation:4},false]]){
  const g=fixture(),u=target(g,x,{radius:99999,...options});cast(g);g.updateAreas(0,0);assert.equal(u.hp<10000,hit,JSON.stringify({x,options}));
 }
});
test('the ring follows its caster and the browser candidate list is bounded to32, excluding normal organs',()=>{
 const g=fixture();const targets=Array.from({length:35},()=>target(g,500));const tower=g.createUnit('tower','red',{...g.player.pos},{hp:10000,maxHp:10000});
 const area=cast(g);g.updateAreas(0,0);assert.equal(targets.filter(u=>u.hp<10000).length,32);assert.equal(tower.hp,10000);
 const old={...g.player.pos};g.player.pos=display({...g.movementRawPosition(old),x:g.movementRawPosition(old).x+5000});g.updateAreas(.901,901);
 assert.deepEqual(area.pos,g.player.pos);assert.equal(targets[0].hp,9775,'old targets are outside the moved source sphere');
});
test('own effect clamps a crossing update to5000 before leaving, while exact endpoint stays active',()=>{
 const g=fixture(),u=target(g),area=cast(g);g.updateAreas(0,0);g.updateAreas(4.05,4050);assert.equal(u.hp,9550);
 g.updateAreas(.99,990);assert.equal(u.hp,9325,'final clamped query5000 accepts after950ms');assert.equal(g.areas.length,0);assert.equal(area.nativeSpin.effect.ended,true);
 const exact=fixture();cast(exact);exact.updateAreas(5,5000);assert.equal(exact.areas.length,1);exact.updateAreas(.001,1);assert.equal(exact.areas.length,0);
});
test('self-centered preview matches the3.5 world radius and casting preserves facing',()=>{
 const g=fixture();g.player.heading=1.2;assert.equal(g.previewSkill(1,{x:1,y:0}),true);assert.deepEqual(g.skillPreview.target,g.player.pos);assert.equal(g.skillPreview.guideRadiusWorld,3.5);
 assert.equal(g.castSkill(1),true);assert.equal(g.player.heading,1.2);g.paused=true;g.update(.04);assert.equal(g.areas[0].nativeSpin.effect.requestedActionMs,0);
});
test('a final zero-delta backlog query can admit a new target after an exact5000 update',()=>{
 const g=fixture(),old=target(g),area=cast(g);g.updateAreas(0,0);g.updateAreas(5,5000);assert.equal(old.hp,9550);
 const newcomer=target(g);g.updateAreas(.001,1);
 assert.equal(old.hp,9550,'same target still rejected at equal effect time');assert.equal(newcomer.hp,9775);
 assert.equal(area.nativeSpin.history.get(newcomer.id).lastAcceptedRelativeMs,5000);assert.equal(g.areas.length,0);
});
