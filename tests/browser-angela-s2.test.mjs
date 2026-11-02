import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
function fixture(){const g=new Game('angela');g.units=[g.player];g.player.pos={x:1000,y:800};g.player.skillRanks[1]=1;return g;}
const display=p=>sourceToSimulation({x:p.x/1000,z:p.z/1000});
const cast=g=>{const p=g.movementRawPosition(g.player.pos);g.skillEffect(g.player,'chaos-cinder',display({...p,x:p.x+10000}),100);return p;};
const step=(g,count)=>{for(let i=0;i<count;i++)g.updateProjectiles(.04,40);};
test('S2 waits past exact root200 and includes one full initial child frame with a retained parent',()=>{
 const g=fixture(),p=cast(g);assert.equal(g.projectiles.length,0);
 step(g,4);assert.equal(g.projectiles.length,0);
 step(g,1);assert.equal(g.projectiles.length,0);assert.equal(g.angelaCinderCasts[0].root.rootMs,200);
 step(g,1);assert.equal(g.angelaCinderCasts.length,1);assert.equal(g.projectiles.length,1);
 const s=g.projectiles[0].nativeCinder.motion;
 assert.equal(s.childActionMs,40);assert.deepEqual(s.position,{x:p.x+580,y:1000,z:p.z});
 assert.equal(s.previousMovementRelativeMs,40);assert.equal(g.areas.length,0);
 step(g,1);assert.deepEqual(g.projectiles[0].nativeCinder.motion.position,{x:p.x+1160,y:1000,z:p.z});
});
test('source midpoint geometry and attacker-distance selection stop on the rear candidate before pool movement',()=>{
 const g=fixture(),p=g.movementRawPosition(g.player.pos);
 const rear=g.createUnit('hero','red',display({...p,x:p.x-600}),{heroId:'arthur',hp:10000,maxHp:10000,magicArmor:0});
 const front=g.createUnit('hero','red',display({...p,x:p.x+700}),{heroId:'arthur',hp:10000,maxHp:10000,magicArmor:0});
 cast(g);step(g,6);
 assert.equal(g.isStunned(rear),true);assert.equal(g.isStunned(front),false);assert.equal(rear.hp,10000);assert.deepEqual(rear.burns,{});
 assert.equal(g.projectiles.length,0);assert.equal(g.areas.length,1);
 const a=g.areas[0],pool=a.nativePool;assert.deepEqual(pool.motion.position,{x:p.x+290,y:1000,z:p.z});
 assert.equal(pool.firstFrameDeltaMs,40);g.updateAreas(.04,40);
 assert.equal(pool.relativeMs,40);assert.deepEqual(pool.motion.position,{x:p.x+330,y:1000,z:p.z});
 assert.equal(rear.burns[g.player.id].count,1,'one14200 mark from pool hurt; auxiliary14201 is not a second passive');
 g.updateAreas(.04,40);assert.equal(pool.relativeMs,80);assert.equal(pool.motion.position.x,p.x+370);
});
test('S2 direct3D collision rejects vertically distant configured targets while travel completion still starts a pool',()=>{
 const g=fixture(),p=g.movementRawPosition(g.player.pos);
 const high=g.createUnit('hero','red',display({...p,x:p.x+500}),{heroId:'arthur',hp:10000,maxHp:10000,nativeElevation:10});
 cast(g);step(g,6);assert.equal(g.isStunned(high),false);assert.equal(g.projectiles.length,1);
 step(g,18);assert.equal(g.projectiles.length,0);assert.equal(high.hp,10000);assert.equal(g.areas.length,1);
 assert.equal(g.areas[0].nativePool.motion.position.x,p.x+10000);
});
test('pool uses its entry direction across caster turns, moves at1000, and leaves before a strict3000 crossing',()=>{
 const g=fixture(),p=cast(g);step(g,23);const pool=g.areas[0].nativePool,entry=pool.motion.position;
 g.player.heading=Math.PI;g.updateAreas(.04,40);assert.equal(pool.motion.position.x,entry.x+40);
 g.updateAreas(2.96,2960);assert.equal(pool.relativeMs,3000);assert.equal(pool.motion.position.x,entry.x+3000);assert.equal(g.areas.length,1);
 const endpoint={...pool.motion.position};g.updateAreas(.001,1);assert.equal(g.areas.length,0);assert.deepEqual(pool.motion.position,endpoint);
});
test('a source removed before root dispatch cancels its pending cast',()=>{
 const g=fixture();cast(g);step(g,4);g.units=[];step(g,1);assert.equal(g.projectiles.length,0);assert.equal(g.angelaCinderCasts.length,0);
});

test('initial control blocks through1000 integer milliseconds, freezes while paused, then releases on crossing',()=>{
 const g=fixture();g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.enterCinderControl(g.player,g.player,1);
 const start={...g.player.pos};g.setInput({move:{x:1,y:0},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:false});
 g.paused=true;assert.equal(g.updateNativeLogic(66),false);g.paused=false;assert.equal(g.cinderControls.get(g.player).inspect().effects[0].currentMs,1);
 g.updateNativeLogic(999);g.updateNativeActors(999);
 assert.equal(g.cinderControls.get(g.player).inspect().effects[0].currentMs,1000);assert.equal(g.isStunned(g.player),true);assert.deepEqual(g.player.pos,start);
 assert.ok(g.renderState().player.stun>0);assert.equal(g.castSkillFor(g.player,0,{x:1200,y:800}),false);
 g.updateNativeLogic(1);g.updateNativeActors(1);assert.equal(g.isStunned(g.player),false);assert.notDeepEqual(g.player.pos,start);
 assert.equal(g.castSkillFor(g.player,0,{x:1200,y:800}),true);
});
test('same-ID replacement drains only its old contribution and does not clear unrelated control',()=>{
 const g=fixture(),u=g.player;g.enterCinderControl(u,u,250);g.enterCinderControl(u,u,66);
 assert.equal(g.cinderControls.get(u).inspect().contributions,2);g.flushTargetActionStops('post');
 assert.equal(g.cinderControls.get(u).inspect().contributions,1);assert.equal(g.isStunned(u),true);
 u.stun=2;g.cinderControls.get(u).advance(935);assert.equal(g.isStunned(u),true);g.flushTargetActionStops('post');
 assert.equal(g.cinderControls.get(u).blocksAbilities(),false);assert.equal(g.isStunned(u),true);assert.equal(u.stun,2);
 u.stun=0;assert.equal(g.isStunned(u),false);
});
test('current practice immunity rejects the initial control without adding a contribution',()=>{
 const g=fixture();g.player.immune=1;g.enterCinderControl(g.player,g.player,66);assert.equal(g.isStunned(g.player),false);assert.equal(g.cinderControls.has(g.player),false);
});
