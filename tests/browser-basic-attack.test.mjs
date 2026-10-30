import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const bundle=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export{createBrowserOrdinaryBasicFlight,advanceBrowserOrdinaryBasicFlight}from'./src/browser-basic-attack';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation,createBrowserOrdinaryBasicFlight,advanceBrowserOrdinaryBasicFlight}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const display=p=>sourceToSimulation({x:p.x/1000,z:p.z/1000});
function fixture(hero='hou-yi'){const g=new Game(hero);g.units=[g.player];g.player.pos={x:1000,y:800};g.player.attack=333;g.preparedHeroAttackSpeedRaw=()=>0;g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};return g;}
function target(g,offset={x:6000,z:0},options={}){const p=g.movementRawPosition(g.player.pos);return g.createUnit('hero','red',display({x:p.x+offset.x,z:p.z+offset.z}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,...options});}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
test('ordinary release enters strictly after200 action milliseconds and fresh child waits for its next pass',()=>{
 const g=fixture(),u=target(g);g.basicAttack(g.player,u);assert.equal(g.projectiles.length,0);assert.equal(g.ordinaryBasicCasts.length,1);
 frame(g,199);assert.equal(g.projectiles.length,0);g.player.pos.x+=5;frame(g,1);assert.equal(g.projectiles.length,0);frame(g,1);
 const p=g.projectiles[0];assert.equal(p.nativeBasic,undefined);assert.equal(p.nativeBasicPending.rootId,16900);assert.equal(u.hp,10000);
 frame(g,66);assert.equal(p.nativeBasic.childMs,66);const moved=p.nativeBasic.positionRaw.x-g.movementRawPosition(g.player.pos).x;assert.ok(moved>800&&moved<800+1188);assert.ok(p.elevation>1&&p.elevation<1.5);
});
test('source flight speed is12000/18000raw per second and converts through unequal map axes',()=>{
 for(const[hero,speed]of[['angela',12000],['hou-yi',18000]])for(const offset of[{x:6000,z:0},{x:0,z:6000}]){
  const g=fixture(hero),u=target(g,offset);g.basicAttack(g.player,u);frame(g,201);const p=g.projectiles[0],start=g.movementRawPosition(g.player.pos);frame(g,100);
  const now=p.nativeBasic.positionRaw,birth={...start,y:hero==='hou-yi'?1500:1000};if(hero==='hou-yi')birth[offset.x?'x':'z']+=800;
  assert.ok(Math.abs(Math.hypot(now.x-birth.x,now.y-birth.y,now.z-birth.z)-speed/10)<2);const expected=display(now);assert.ok(Math.hypot(p.pos.x-expected.x,p.pos.y-expected.y)<.001);assert.equal(u.hp,10000);
 }
});
test('the stable execution victim receives one integer physical hit; bystanders cannot intercept',()=>{
 const g=fixture(),bystander=target(g,{x:1000,z:0}),u=target(g,{x:3500,z:0},{armor:600,magicArmor:0});g.basicAttack(g.player,u);frame(g,201);frame(g,100);assert.equal(u.hp,10000);frame(g,67);
 assert.equal(u.hp,9834);assert.equal(bystander.hp,10000);assert.equal(g.projectiles.length,0);assert.equal(g.player.attackStacks,1);frame(g,201);assert.equal(u.hp,9834);
});
test('victim movement refreshes homing destination; amount snapshot is explicitly chosen at release',()=>{
 const g=fixture(),u=target(g,{x:6000,z:0});g.basicAttack(g.player,u);g.player.attack=444;frame(g,201);g.player.attack=999;frame(g,100);
 const p=g.projectiles[0];u.pos=display({...p.nativeBasic.positionRaw,z:p.nativeBasic.positionRaw.z+1800});frame(g,100);
 assert.equal(u.hp,9556);assert.equal(g.projectiles.length,0);
});
test('shield absorption consumes the one-shot Tick, while protected recipient admission can reject it',()=>{
 const g=fixture(),u=target(g,{x:1000,z:0},{shield:500});g.basicAttack(g.player,u);frame(g,201);frame(g,100);assert.equal(u.hp,10000);assert.equal(u.shield,167);assert.equal(g.projectiles.length,0);
 const flight=createBrowserOrdinaryBasicFlight(16900,1,{x:0,y:0,z:0});assert.deepEqual(advanceBrowserOrdinaryBasicFlight(flight,100,{x:1000,y:0,z:0},false),[]);assert.equal(flight.hitConsumed,true);assert.equal(flight.ended,true);
 assert.deepEqual(advanceBrowserOrdinaryBasicFlight(flight,0,{x:1000,y:0,z:0},true),[]);
});
test('pre-release death cancels; released browser projectiles survive source death but never retarget a dead victim',()=>{
 const g=fixture(),u=target(g);g.basicAttack(g.player,u);g.player.dead=true;frame(g,201);assert.equal(g.projectiles.length,0);assert.equal(g.ordinaryBasicCasts.length,0);
 g.player.dead=false;g.basicAttack(g.player,u);frame(g,201);g.player.dead=true;frame(g,400);assert.equal(u.hp,9667);
 g.player.dead=false;u.dead=false;g.basicAttack(g.player,u);frame(g,201);u.dead=true;const other=target(g);frame(g,400);assert.equal(other.hp,10000);assert.equal(g.projectiles.length,0);
});
test('movement endpoint is inclusive and a crossing does not force a final movement/hit',()=>{
 const a=createBrowserOrdinaryBasicFlight(16900,1,{x:0,y:0,z:0}),dest={x:54000,y:0,z:0};assert.equal(advanceBrowserOrdinaryBasicFlight(a,3000,dest,true).length,3);assert.equal(a.ended,true);
 const b=createBrowserOrdinaryBasicFlight(16900,1,{x:0,y:0,z:0});assert.deepEqual(advanceBrowserOrdinaryBasicFlight(b,3001,dest,true),[]);assert.deepEqual(b.positionRaw,{x:0,y:0,z:0});assert.equal(b.movementLeft,true);assert.equal(b.ended,false);
 advanceBrowserOrdinaryBasicFlight(b,1999,dest,true);assert.equal(b.ended,false);advanceBrowserOrdinaryBasicFlight(b,1,dest,true);assert.equal(b.ended,true);
});
test('pause freezes pending roots and released child clocks',()=>{
 const g=fixture(),u=target(g);g.basicAttack(g.player,u);g.paused=true;g.update(.04);assert.equal(g.ordinaryBasicCasts[0].rootMs,0);
 g.paused=false;frame(g,201);g.paused=true;g.update(.04);assert.ok(g.projectiles[0].nativeBasicPending);assert.equal(g.projectiles[0].nativeBasic,undefined);
});
test('source affine birth uses the current physical pose at child entry, independently of prior aim',()=>{
 const g=fixture(),u=target(g),origin=g.movementRawPosition(g.player.pos);g.basicAttack(g.player,u);frame(g,201);
 g.player.heading=Math.PI/2;g.player.pos=display({...origin,x:origin.x+1000});frame(g,0);const p=g.projectiles[0];assert.equal(p.nativeBasic,undefined);assert.ok(p.nativeBasicPending);
 frame(g,1);const raw=p.nativeBasic.positionRaw;
 // First positive pass births at currentpose(0,1500,800 local), then moves
 // only18raw. The old releasepose or sidewaysbirth cannot satisfy these bounds.
 assert.ok(raw.x>origin.x+1000&&raw.x<=origin.x+1018);assert.ok(raw.z>=origin.z-800&&raw.z<=origin.z-796);assert.ok(raw.y>=1497&&raw.y<1500);
 assert.ok(p.elevation>1.497&&p.elevation<1.5);
 const a=fixture('angela'),v=target(a);for(let i=0;i<3;i++)a.basicAttack(a.player,v);frame(a,201);assert.deepEqual(a.projectiles.map(p=>p.nativeBasicPending.rootId),[14200,14201,14202]);
});
test('known target destination uses source size.x coefficient and bullet height independently of simulation radius',()=>{
 for(const[hero,height,size]of[['angela',1000,400],['arthur',1200,400],['hou-yi',1200,500]]){
  const g=fixture(),u=target(g,{x:6000,z:0},{heroId:hero,radius:99999,nativeElevation:2});g.basicAttack(g.player,u);frame(g,201);const p=g.projectiles[0],t=g.movementRawPosition(u.pos);frame(g,500);
  assert.equal(p.nativeBasic.positionRaw.x,t.x-size);assert.equal(p.nativeBasic.positionRaw.z,t.z);assert.equal(p.nativeBasic.positionRaw.y,2000+height);assert.equal(p.nativeBasic.destinationPolicy,'source-adjusted');assert.equal(u.hp,9667);
 }
});
test('unknown jungle target explicitly retains flat proxy, while exact lane identities use source destination fields',()=>{
 const g=fixture(),origin=g.movementRawPosition(g.player.pos);const monster=g.createUnit('monster','neutral',display({x:origin.x+6000,z:origin.z}),{hp:10000,maxHp:10000,armor:0});g.basicAttack(g.player,monster);frame(g,201);const p=g.projectiles[0];frame(g,100);
 assert.equal(p.nativeBasic.destinationPolicy,'flat-proxy');assert.equal(p.nativeBasic.positionRaw.y,0);
 const lane=g.createUnit('minion','red',display({x:origin.x+6000,z:origin.z}),{nativeUnitKey:'166000:1',hp:10000,maxHp:10000,armor:0});g.basicAttack(g.player,lane);frame(g,201);const q=g.projectiles.at(-1);frame(g,0);assert.ok(q.nativeBasicPending);frame(g,1);assert.equal(q.nativeBasic.destinationPolicy,'source-adjusted');
});
