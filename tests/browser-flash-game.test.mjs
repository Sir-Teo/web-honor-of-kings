import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation,simulationToSource}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {Game,sourceToSimulation,simulationToSource}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(hero='angela',raw=[0,0,0],direction=[1000,0,0]){
 const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:raw[0]/1000,z:raw[2]/1000});p.nativeElevation=raw[1]/1000;
 const target=sourceToSimulation({x:(raw[0]+direction[0])/1000,z:(raw[2]+direction[2])/1000});
 g.setInput({move:{x:0,y:0},aim:{x:target.x-p.pos.x,y:target.y-p.pos.y},pointerWorld:{x:0,y:0},attack:false});
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.updateStructure=()=>{};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 g.advanceArthurPassiveActions=()=>{};g.deliverArthurPassive=()=>{};g.advanceHeroRegeneration=()=>{};g.advanceManaRegeneration=()=>{};
 return{g,p,tick:(ms=66)=>{g.updateNativeLogic(ms);g.updateNativeActors(ms);},view:()=>g.renderState().flash,raw:()=>{const s=simulationToSource(p.pos);return[Math.round(s.x*1000),Math.round((p.nativeElevation??0)*1000),Math.round(s.z*1000)];}};
}
test('all three heroes Flash in the first positive Action phase and count cooldown in Actor time',()=>{
 for(const hero of ['arthur','angela','hou-yi']){
  const f=fixture(hero),before={...f.p.pos};assert.equal(f.g.flash(),true);assert.equal(f.g.flash(),false);assert.deepEqual(f.p.pos,before);assert.equal(f.g.snapshot().flashCooldown,0);
  f.g.updateNativeLogic(66);assert.deepEqual(f.raw(),[4000,0,0]);assert.equal(f.g.snapshot().flashCooldown,120);assert.equal(f.view().positionRequests,1);
  f.g.updateNativeActors(66);assert.equal(f.g.snapshot().flashCooldown,119.934);
  f.tick();assert.deepEqual(f.raw(),[4000,0,0]);assert.equal(f.view().moveUpdates,1);assert.equal(f.view().moveLeaves,1);assert.equal(f.view().positionRequests,2);assert.equal(f.view().unsupported,0);
  f.tick();assert.equal(f.view().rootMs,198);f.tick();assert.equal(f.view().rootMs,null);assert.deepEqual(f.raw(),[4000,0,0]);
 }
});
test('normal Game wall Flash retains the second native normalization and completed Leave current point',()=>{
 const f=fixture('angela',[-13164,70,77]);f.g.flash();f.tick();assert.deepEqual(f.raw(),[-9176,0,-320]);
 // The player can move between the teleport and Leave. Completion validates
 // the physical current point rather than returning to initial94.
 f.p.pos=sourceToSimulation({x:-20,z:-20});f.tick();assert.deepEqual(f.raw(),[-20000,0,-20000]);assert.equal(f.view().unsupported,0);
});
test('a late first132ms pass still reaches incomplete Leave without inventing a normal Update',()=>{
 const f=fixture();f.g.flash();f.tick(132);assert.deepEqual(f.raw(),[4000,0,0]);assert.equal(f.view().moveEnters,1);assert.equal(f.view().moveUpdates,0);assert.equal(f.view().moveLeaves,1);assert.equal(f.view().positionRequests,1);assert.equal(f.view().unsupported,0);
 const exact=fixture();exact.g.flash();exact.tick(100);assert.equal(exact.view().moveUpdates,1);assert.equal(exact.view().moveLeaves,0);exact.tick(1);assert.equal(exact.view().moveLeaves,1);
});
test('pause freezes pending Flash and cooldown, with already pending Actor time flushed once',()=>{
 const f=fixture();f.g.flash();f.g.setPaused(true);const before=f.view();for(let i=0;i<4;i++)f.tick();assert.deepEqual(f.view(),before);
 f.g.setPaused(false);f.g.updateNativeLogic(66);f.g.setPaused(true);assert.equal(f.g.snapshot().flashCooldown,120);assert.equal(f.g.updateNativeActors(66),true);assert.equal(f.g.snapshot().flashCooldown,119.934);assert.equal(f.g.updateNativeActors(66),false);
 const stopped=f.view();for(let i=0;i<4;i++)f.tick();assert.deepEqual(f.view(),stopped);
});
test('source cooldown ends at exact integer expiry and does not refund cancelled old-life roots',()=>{
 const f=fixture();f.g.flash();f.tick();f.p.dead=true;f.p.respawn=0;f.tick();assert.equal(f.p.dead,false);assert.equal(f.view().cancelled,1);assert.equal(f.view().rootMs,null);assert.equal(f.g.flash(),false);
 while(f.view().cooldownMs>1000)f.tick(1000);f.tick(f.view().cooldownMs-1);assert.equal(f.g.flash(),false);f.tick(1);assert.equal(f.g.flash(),true);
});
test('accepted Flash cancels Recall and preserves zero-direction abort while still starting source cooldown',()=>{
 const f=fixture('angela',[0,0,0],[0,0,0]);f.g.recall();assert.equal(f.g.flash(),true);assert.equal(f.g.renderState().recallChannel.active,false);f.tick();assert.deepEqual(f.raw(),[0,0,0]);assert.equal(f.view().positionRequests,0);assert.equal(f.g.snapshot().flashCooldown,119.934);
});
