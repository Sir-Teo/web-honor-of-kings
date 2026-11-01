import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export{BROWSER_HERO_REGENERATION_PROFILE}from'./src/browser-hero-regeneration-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{Game,sourceToSimulation,BROWSER_HERO_REGENERATION_PROFILE:profile}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(hero='angela',level=1){const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.hp=1000;p.level=level;g.updatePlayer=()=>{};g.updateBot=()=>{};
 // Isolate ordinary regeneration from separately tested Arthur passive and
 // wave/AI producers. Native logic→pending Actor delivery remains in use.
 g.advanceArthurPassiveActions=()=>{};g.deliverArthurPassive=()=>{};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 return{g,p,tick:()=>{g.updateNativeLogic(66);g.updateNativeActors(66);},state:()=>g.renderState().heroRegeneration};}
test('all three heroes wait through4950 Actor ms and heal the source Property16 amount at5016',()=>{
 for(const[hero,amount]of[['angela',47],['arthur',55],['hou-yi',41]]){
  const f=fixture(hero);for(let i=0;i<75;i++)f.tick();assert.equal(f.p.hp,1000);assert.equal(f.state().playerAccumulatorMs,4950);assert.equal(f.state().requests,0);
  f.tick();assert.equal(f.p.hp,1000+amount);assert.equal(f.state().playerAccumulatorMs,16);assert.equal(f.state().requests,1);
 }
});
test('regen samples current role-level growth and explicit flat0 rather than the unattributed native bonus',()=>{
 for(const[hero,level,amount]of[['angela',4,53],['arthur',4,65],['hou-yi',4,47],['angela',15,76],['arthur',15,106],['hou-yi',15,71]]){
  const f=fixture(hero,level);f.p.itemAttackSpeedRaw=20000;for(let i=0;i<76;i++)f.tick();assert.equal(f.p.hp,1000+amount);assert.equal(f.state().playerAccumulatorMs,16);
 }
 assert.equal(profile.flat58Policy,0);
});
test('Action/render work cannot advance ordinary regeneration without the Actor phase',()=>{
 const f=fixture();for(let i=0;i<80;i++){f.g.observeRenderDelta(.1);f.g.advanceActions(.066,66,true);}
 assert.equal(f.p.hp,1000);assert.equal(f.state().playerAccumulatorMs,0);assert.equal(f.state().requests,0);
 for(let i=0;i<76;i++)f.tick();assert.equal(f.p.hp,1047);
});
test('dead Actor updates reset partial clock and prevent a pre-death pulse from carrying into revival',()=>{
 const f=fixture();for(let i=0;i<50;i++)f.tick();assert.equal(f.state().playerAccumulatorMs,3300);
 f.p.dead=true;f.p.respawn=100;f.tick();assert.equal(f.state().playerAccumulatorMs,0);assert.equal(f.p.hp,1000);
 f.p.dead=false;for(let i=0;i<75;i++)f.tick();assert.equal(f.p.hp,1000);f.tick();assert.equal(f.p.hp,1047);assert.equal(f.state().deadUpdates,1);
});
test('ordinary integer setter caps HP and makes the fractional browser-to-native bridge explicit',()=>{
 const f=fixture();f.p.hp=1000.75;for(let i=0;i<76;i++)f.tick();assert.equal(f.p.hp,1047);
 const cap=fixture();cap.p.maxHp=1000.75;cap.p.hp=1000.75;for(let i=0;i<76;i++)cap.tick();assert.equal(cap.p.hp,1000);assert.equal(cap.state().integerBridgeLoss,.75);
});
test('ordinary clock also ticks at base independently of global fountain packets',()=>{
 const f=fixture();f.p.pos={...f.p.spawn};f.p.hp=100;f.tick();assert.equal(f.p.hp,100);assert.equal(f.state().playerAccumulatorMs,66);assert.equal(f.state().requests,0);
 for(let i=0;i<3;i++)f.tick();assert.equal(f.p.hp,100+Math.trunc(f.p.maxHp*.05));assert.equal(f.state().requests,0);
 for(let i=0;i<72;i++)f.tick();assert.equal(f.state().requests,1);assert.equal(f.state().playerAccumulatorMs,16);
});
test('pause freezes the Actor regeneration clock and resumes with the retained remainder',()=>{
 const f=fixture();for(let i=0;i<40;i++)f.tick();f.g.setPaused(true);for(let i=0;i<100;i++)f.tick();assert.equal(f.state().playerAccumulatorMs,2640);assert.equal(f.p.hp,1000);
 f.g.setPaused(false);for(let i=0;i<36;i++)f.tick();assert.equal(f.state().requests,1);assert.equal(f.p.hp,1047);assert.equal(f.state().playerAccumulatorMs,16);
});
