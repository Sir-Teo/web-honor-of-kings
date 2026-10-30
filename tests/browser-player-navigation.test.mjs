import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{BrowserPlayerNavigation}from'./src/browser-player-navigation';export{sourceToSimulation}from'./src/native-layout';export{nativeFlatNavPointNode}from'./src/native-flat-navigation-resolver';export{NATIVE_FLAT_NAV_MESH}from'./src/native-flat-navigation-mesh-profile';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,BrowserPlayerNavigation,sourceToSimulation,nativeFlatNavPointNode,NATIVE_FLAT_NAV_MESH}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:browser-player-navigation\n').toString('base64'));
const proof=JSON.parse(readFileSync('public/reference/native-navigation/flat-resolver.json'));
const display=p=>sourceToSimulation({x:p[0]/1000,z:p[2]/1000});
test('source grid + resolver compose for the retained native blocked-edge case',()=>{
 const f=proof.fixtures[0],nav=new BrowserPlayerNavigation();assert.equal(nativeFlatNavPointNode(NATIVE_FLAT_NAV_MESH,f.startRawInt3),f.initialNode);nav.state=structuredClone(f.preparedState);
 assert.deepEqual(nav.step(f.startRawInt3,f.requestedRawInt3),f.resolvedRawInt3);assert.deepEqual(nav.state,f.outputState);assert.equal(nav.lastResult.contacted,true);assert.notDeepEqual(f.requestedRawInt3,f.resolvedRawInt3);
});
test('Game player stepping commits source wall sliding instead of the requested point',()=>{
 const f=proof.fixtures[0],g=new Game('hou-yi');g.units=[g.player];g.player.pos=display(f.startRawInt3);g.player.nativeElevation=f.startRawInt3[1]/1000;g.player.speed=30000;
 g.moveUniform(g.player,display(f.requestedRawInt3),200);const raw=g.movementRawPosition(g.player.pos);assert.deepEqual([raw.x,Math.round(g.player.nativeElevation*1000),raw.z],f.resolvedRawInt3);assert.equal(g.playerNavigation.lastResult.contacted,true);assert.deepEqual(g.playerNavigation.state,f.outputState);
});
test('normal player input moves from the actual fountain and keeps source integer steps',()=>{
 const g=new Game('arthur');g.units=[g.player];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};const start=g.movementRawPosition(g.player.pos);g.setInput({move:{x:1,y:0},aim:{x:1,y:0},pointerWorld:{x:0,y:0},attack:false});
 for(let i=0;i<10;i++)g.update(.02);const end=g.movementRawPosition(g.player.pos);assert.equal(g.playerNavigation.lastResult.status,'resolved');assert.ok(Math.hypot(end.x-start.x,end.z-start.z)>100);assert.notDeepEqual(g.player.pos,g.player.spawn);
});
test('repeated same commands preserve wall history; stop resets through the chosen zero request',()=>{
 const f=proof.fixtures[0],nav=new BrowserPlayerNavigation();nav.request([1000,0,0]);nav.step(f.startRawInt3,f.requestedRawInt3);assert.equal(nav.state.active,true);const state=nav.state;nav.request([1000,0,0]);assert.equal(nav.state,state);
 nav.stop();assert.equal(nav.state.active,false);assert.deepEqual(nav.state.vectors,[[0,0,0],[0,0,0],[0,0,0],[0,0,0]]);
});
test('unsupported recovery or an unadmitted start holds position with an explicit internal diagnostic',()=>{
 const nav=new BrowserPlayerNavigation(),bad=[100000,0,100000];assert.deepEqual(nav.step(bad,[100100,0,100000]),bad);assert.equal(nav.lastResult.status,'unsupported');assert.equal(nav.lastResult.reason,'outside-captured-initial-query-domain');
 assert.equal(nav.unsupportedSteps,1);assert.equal(nav.resolvedSteps,0);
 const f=proof.fixtures[0];assert.deepEqual(nav.step(f.startRawInt3,[f.startRawInt3[0]+6001,0,f.startRawInt3[2]]),f.startRawInt3);assert.equal(nav.lastResult.reason,'outside-admitted-frame-step');
 assert.equal(nav.unsupportedSteps,2);
});
test('pause prevents navigation requests; chosen respawn clears cached contact state',()=>{
 const g=new Game('arthur'),f=proof.fixtures[0];g.units=[g.player];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.playerNavigation.state=structuredClone(f.outputState);g.paused=true;const before=g.playerNavigation.state;g.update(.02);assert.equal(g.playerNavigation.state,before);
 g.paused=false;g.player.dead=true;g.player.respawn=0;g.update(.001);assert.equal(g.playerNavigation.state.active,false);assert.equal(g.player.nativeElevation,0);assert.equal(g.playerNavigation.lastResult,null);
});
test('unported bot path movement retains its existing branch instead of sharing player state',()=>{
 const g=new Game('hou-yi');const bot=g.units.find(u=>u.kind==='hero'&&!u.player);const original=g.playerNavigation.state;const start={...bot.pos};g.moveUniform(bot,{x:bot.pos.x+100,y:bot.pos.y},20);assert.notDeepEqual(bot.pos,start);assert.equal(g.playerNavigation.state,original);assert.equal(g.playerNavigation.lastResult,null);
});
