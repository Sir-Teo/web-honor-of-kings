import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:hou-strengthened-game\n').toString('base64'));
function fixture(distance=6000){
 const g=new Game('hou-yi');g.units=[g.player];g.player.pos={x:1000,y:800};g.player.attack=333;g.player.power=100;g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 // Unit-rate root fixture isolates authored local event boundaries.
 g.preparedHeroAttackSpeedRaw=()=>0;for(let i=0;i<3;i++)g.applyHouYiPassiveHit(g.player,'ordinary-main',16);
 const p=g.movementRawPosition(g.player.pos),t=g.createUnit('hero','red',sourceToSimulation({x:(p.x+distance)/1000,z:p.z/1000}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:600});return{g,t};
}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
function children(g,t){g.basicAttack(g.player,t);frame(g,201);frame(g,16);return[...g.projectiles];}
test('root200 equality does notfire; fanout and movingchildren each wait a distinct later snapshot',()=>{
 const{g,t}=fixture();g.basicAttack(g.player,t);assert.equal(g.projectiles.length,0);frame(g,200);assert.equal(g.houYiStrengthenedCasts[0].rootMs,200);assert.equal(g.houYiStrengthenedFanouts.length,0);
 frame(g,1);assert.equal(g.houYiStrengthenedFanouts.length,1);assert.equal(g.projectiles.length,0);frame(g,0);assert.equal(g.projectiles.length,0);
 frame(g,16);assert.equal(g.houYiStrengthenedFanouts.length,0);assert.equal(g.projectiles.length,3);assert.ok(g.projectiles.every(p=>p.nativeHouYiStrengthenedPending&&!p.nativeHouYiStrengthened));frame(g,0);assert.ok(g.projectiles.every(p=>p.nativeHouYiStrengthenedPending));
 frame(g,16);assert.ok(g.projectiles.every(p=>p.nativeHouYiStrengthened.clock.requestedTimeMs===16));assert.equal(g.projectiles[0].nativeHouYiStrengthened.clock.entered,true);assert.equal(g.projectiles[1].nativeHouYiStrengthened.clock.entered,false);assert.equal(t.hp,10000);
});
test('side arrows enter strictly after132 and264 childms with authored acceleration and offsets',()=>{
 const{g,t}=fixture(12000),ps=children(g,t);frame(g,132);assert.equal(ps[0].nativeHouYiStrengthened.clock.entered,true);assert.equal(ps[1].nativeHouYiStrengthened.clock.entered,false);assert.equal(ps[1].nativeHouYiStrengthened.velocityRaw,12000);
 const sideBirth={...ps[1].nativeHouYiStrengthened.positionRaw};frame(g,1);assert.equal(ps[1].nativeHouYiStrengthened.clock.entered,true);assert.equal(ps[1].nativeHouYiStrengthened.velocityRaw,12050);assert.notDeepEqual(ps[1].nativeHouYiStrengthened.positionRaw,sideBirth);
 frame(g,131);assert.equal(ps[2].nativeHouYiStrengthened.clock.entered,false);frame(g,1);assert.equal(ps[2].nativeHouYiStrengthened.clock.entered,true);assert.equal(ps[2].nativeHouYiStrengthened.velocityRaw,12050);
});
test('all three stable-victim arrows preserve physicalandmagic requests with separate integer armor',()=>{
 const{g,t}=fixture(),ps=children(g,t);for(let i=0;i<16;i++)frame(g,66);
 assert.equal(g.projectiles.length,0);assert.equal(t.hp,9595);for(const[index,p]of ps.entries())assert.deepEqual(p.nativeHouYiImpactRequests,[{combineId:index===0?169010:169012,rawNormalAmount:133,damageType:0},{combineId:169011,rawNormalAmount:4,damageType:1,param15Raw:10}]);
 assert.equal(g.houYiPassives.get(g.player).state.nextBrowserEffectId,7,'only mainrefreshes layer+113, sidesdo not installcontexts');
});
test('APzero still records the distinct169011 request; bystanders never intercept selected arrows',()=>{
 const{g,t}=fixture(3500);g.player.power=0;const origin=g.movementRawPosition(g.player.pos);const b=g.createUnit('hero','red',sourceToSimulation({x:(origin.x+1500)/1000,z:origin.z/1000}),{heroId:'arthur',hp:10000,maxHp:10000});const ps=children(g,t);for(let i=0;i<15;i++)frame(g,66);
 assert.equal(b.hp,10000);assert.equal(t.hp,9601);assert.ok(ps.every(p=>p.nativeHouYiImpactRequests[1].combineId===169011&&p.nativeHouYiImpactRequests[1].rawNormalAmount===0&&p.nativeHouYiImpactRequests[1].param15Raw===10));
});
test('release snapshots stats but birth uses each later currentphysicalcaster pose',()=>{
 const{g,t}=fixture(12000);g.basicAttack(g.player,t);frame(g,201);g.player.attack=999;g.player.power=999;frame(g,16);const ps=[...g.projectiles];g.player.heading=Math.PI/2;g.player.pos.x+=10;const current=g.movementRawPosition(g.player.pos);frame(g,1);
 assert.equal(ps[1].nativeHouYiStrengthened.positionRaw.x,current.x-500);assert.equal(ps[1].nativeHouYiStrengthened.positionRaw.z,current.z-1000);assert.equal(ps[1].nativeHouYiStrengthened.positionRaw.y,1200);assert.equal(ps[1].damage,133);assert.equal(ps[1].nativeHouYiMagicAmount.rawNormalAmount,4);
});
test('source death cancels pendingroot but released children persist; targetloss never retargets',()=>{
 const a=fixture();a.g.basicAttack(a.g.player,a.t);a.g.player.dead=true;frame(a.g,201);assert.equal(a.g.houYiStrengthenedFanouts.length,0);
 const{g,t}=fixture(3500),ps=children(g,t);g.player.dead=true;for(let i=0;i<15;i++)frame(g,66);assert.equal(t.hp,9595);assert.ok(ps.every(p=>p.nativeHouYiStrengthened.hitConsumed));
 const q=fixture();const shots=children(q.g,q.t);q.t.dead=true;frame(q.g,66);assert.equal(q.g.projectiles.length,0);assert.ok(shots.every(p=>p.life===0));
});
test('pausefreezes root/fanout/child clocks; unsupported targets explicitly keep genericproxy',()=>{
 const{g,t}=fixture();g.basicAttack(g.player,t);g.paused=true;g.update(.04);assert.equal(g.houYiStrengthenedCasts[0].rootMs,0);g.paused=false;frame(g,201);g.paused=true;g.update(.04);assert.equal(g.houYiStrengthenedFanouts[0].localMs,0);
 const q=fixture();q.t.heroId=undefined;q.g.basicAttack(q.g.player,q.t);assert.equal(q.g.projectiles.length,3);assert.equal(q.g.houYiStrengthenedCasts.length,0);assert.ok(q.g.projectiles.every(p=>!p.nativeHouYiStrengthened));
});
