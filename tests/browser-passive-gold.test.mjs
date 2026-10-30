import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({entryPoints:['src/game.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const{Game}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:passive-gold-game-tests\n').toString('base64'));
function fixture(){const g=new Game('hou-yi');g.units=[g.player];g.updatePlayer=()=>{};g.updateBot=()=>{};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];return g;}
function step(g,delta=66){g.updateNativeLogic(delta);g.updateNativeActors(delta);}
function to(g,time){while(g.logicalElapsedMs<time)step(g);}

test('ordinary heroes retain initial300 gold until the first source pulse at30 seconds',()=>{
 const g=fixture();assert.equal(g.player.gold,300);to(g,29040);assert.equal(g.player.gold,300);
 to(g,30030);assert.equal(g.player.gold,303);to(g,31020);assert.equal(g.player.gold,306);
 assert.equal(Number.isInteger(g.player.gold),true);assert.equal(g.player.xp,0,'raw auto-XP metadata is not a certified final XP grant');
});

test('one global pulse awards every ordinary hero including dead heroes, never non-hero controls',()=>{
 const g=fixture(),ally=g.createUnit('hero','blue',{x:0,y:0},{heroId:'angela',dead:true,respawn:999});
 const creep=g.createUnit('minion','blue',{x:1,y:0},{gold:0});to(g,30030);
 assert.equal(g.player.gold,303);assert.equal(ally.gold,303);assert.equal(ally.dead,true);assert.equal(creep.gold,0);
 const d=g.renderState().battleGold;assert.equal(d.goldAwarded,6);assert.equal(d.heroAwards,2);assert.equal(d.rawAutoXpApplied,false);
});

test('gold belongs to logical delivery and a deferred Actor flush cannot award it twice',()=>{
 const g=fixture();to(g,29964);assert.equal(g.player.gold,300);
 assert.equal(g.updateNativeLogic(66),true);assert.equal(g.player.gold,303);
 g.setPaused(true);assert.equal(g.updateNativeActors(66),true);assert.equal(g.player.gold,303);
 const before=JSON.stringify(g.renderState().battleGold);assert.equal(g.updateNativeLogic(66),false);assert.equal(g.updateNativeActors(66),false);
 assert.equal(JSON.stringify(g.renderState().battleGold),before);assert.equal(g.logicalElapsedMs,30030);
});

test('render rate does not change gold pulses and legacy combined updates share the same integer clock',()=>{
 const split=fixture(),combined=fixture();to(split,31020);
 for(let i=0;i<775;i++){combined.observeRenderDelta(i%2?1/144:1/30);combined.update(.04);}combined.update(.02);
 assert.equal(combined.logicalElapsedMs,31020);assert.equal(combined.player.gold,split.player.gold);assert.equal(combined.player.gold,306);
});
