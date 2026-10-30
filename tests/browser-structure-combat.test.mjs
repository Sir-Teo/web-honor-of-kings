import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:structure-game-test\n').toString('base64'));
const tierStats={1690:[7500,510],1693:[7500,510],1691:[8500,510],1694:[8500,510],1696:[9000,630],1697:[9000,630],1698:[9000,630],1699:[9000,630],16100:[9000,630],16101:[9000,630],92:[9000,420],95:[9000,420]};
function fixture(kind='tower'){
 const g=new Game('arthur'),s=g.units.find(u=>u.kind===kind);g.units=[s];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};return{g,s};
}
function target(g,s,offset={x:1000,z:0},kind='hero',options={}){const p=g.movementRawPosition(s.pos);return g.createUnit(kind,s.team==='blue'?'red':'blue',sourceToSimulation({x:(p.x+offset.x)/1000,z:(p.z+offset.z)/1000}),{hp:10000,maxHp:10000,armor:0,...options});}
const step=(g,ms)=>{for(let i=0;i<ms;i+=40)g.update(Math.min(40,ms-i)/1000);};
test('all20structures initialize from source tier/config stats and ordinary ready slot',()=>{
 const g=new Game('arthur'),structures=g.units.filter(u=>u.kind==='tower'||u.kind==='base');assert.equal(structures.length,20);
 for(const u of structures){assert.deepEqual([u.hp,u.maxHp,u.attack,u.armor,u.magicArmor],[tierStats[u.nativeConfigId][0],tierStats[u.nativeConfigId][0],tierStats[u.nativeConfigId][1],200,200]);assert.equal(g.basicCooldownReady(u),true);assert.equal(u.attackTimer,0);}
});
test('dynamic source attack uses integer global logical time and exact threshold semantics without healing',()=>{
 const{g,s}=fixture();g.player.dead=true;g.player.respawn=Infinity;s.hp-=321;step(g,60000);
 assert.equal(g.logicalElapsedMs,60000);assert.equal(s.attack,510);assert.equal(s.hp,7179);g.update(.001);assert.equal(s.attack,513);assert.equal(s.hp,7179);
 const c=fixture('base');c.g.logicalElapsedMs=60000;c.s.hp=1234;c.g.update(.001);assert.equal(c.s.attack,423);assert.equal(c.s.hp,1234);assert.equal(c.s.maxHp,9000);
});
test('source growth does not depend on browser level, structure age or HP fraction',()=>{
 const{g,s}=fixture();s.level=15;s.hp=1000;g.logicalElapsedMs=599999;g.update(.001);assert.equal(s.attack,540);assert.equal(s.hp,1000);assert.equal(s.maxHp,7500);
 g.update(.001);assert.equal(s.attack,540);const inner=g.createUnit('tower',s.team,{...s.pos},{nativeConfigId:1696,hp:100,maxHp:100});g.update(.001);assert.equal(inner.attack,724);assert.equal(inner.maxHp,9000);assert.equal(inner.hp,100);
});
test('known structures use source raw center range inclusively, independently of targetY and huge radius',()=>{
 for(const kind of['tower','base'])for(const axis of['x','z']){
  const{g,s}=fixture(kind),range=kind==='tower'?8900:10100,off={x:0,z:0};off[axis]=range;
  const edge=target(g,s,off,'hero',{radius:9999,nativeElevation:2000}),outsideOff={...off};outsideOff[axis]++;
  const outside=target(g,s,outsideOff);assert.equal(g.basicSearchContains(s,edge),true);assert.equal(g.basicSearchContains(s,outside),false);assert.equal(g.nearestBasicEnemy(s),edge);
  g.updateStructure(s);assert.equal(g.projectiles.length,1);assert.equal(g.basicCooldowns.get(s).totalMs,kind==='tower'?900:1200);
 }
});
test('browser minion priority uses only in-range candidates and cannot be enlarged by proxy target radius',()=>{
 const{g,s}=fixture();target(g,s,{x:9000,z:0},'minion',{radius:99999});const hero=target(g,s,{x:4000,z:0});g.updateStructure(s);assert.equal(g.projectiles.length,1);assert.equal(g.projectiles[0].damage,s.attack);assert.equal(g.basicCooldownReady(s),false);
 const aimed=g.projectiles[0].velocity;assert.ok(aimed.x>0);assert.equal(g.nearestBasicEnemy(s,u=>u.kind==='hero'),hero);
});
test('cooldown readies at exact native countdown endpoint and remains independent of HP refresh',()=>{
 const{g,s}=fixture();target(g,s);g.updateStructure(s);g.advanceBasicCooldown(s,899,.899);assert.equal(g.basicCooldownReady(s),false);g.advanceBasicCooldown(s,1,.001);assert.equal(g.basicCooldownReady(s),true);g.updateStructure(s);assert.equal(g.projectiles.length,2);assert.equal(g.basicCooldowns.get(s).remainingMs,900);
});
test('pause freezes source growth, integer elapsed and cooldown; fractional milliseconds use Game carry',()=>{
 const{g,s}=fixture();target(g,s);g.updateStructure(s);g.paused=true;g.update(.04);assert.equal(g.logicalElapsedMs,0);assert.equal(g.basicCooldowns.get(s).remainingMs,900);
 g.paused=false;g.units=[s];g.update(.0005);g.update(.0005);assert.equal(g.logicalElapsedMs,1);assert.equal(g.basicCooldowns.get(s).remainingMs,899);
});
