import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function fixture(hero='angela',level=1){
  const g=new Game(hero),p=g.player;g.units=[p];p.pos=sourceToSimulation({x:-20,z:-20});p.mana=100;p.level=level;
  g.updatePlayer=()=>{};g.updateBot=()=>{};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
  return{g,p,tick:(ms=66)=>{g.updateNativeLogic(ms);g.updateNativeActors(ms);},state:()=>g.renderState().manaRegeneration};
}
test('Angela and Hou Yi recover integer mana on fresh entry then source countdown boundaries',()=>{
  for(const hero of ['angela','hou-yi']){
    const f=fixture(hero);f.tick();assert.equal(f.p.mana,103);assert.equal(f.state().playerRemainingMs,1000);
    for(let i=0;i<15;i++)f.tick();assert.equal(f.p.mana,103);assert.equal(f.state().playerRemainingMs,10);
    f.tick();assert.equal(f.p.mana,106);assert.equal(f.state().playerRemainingMs,944);
    for(let i=0;i<14;i++)f.tick();assert.equal(f.p.mana,106);f.tick();assert.equal(f.p.mana,109);assert.equal(f.state().playerRemainingMs,954);
  }
});
test('mana growth follows soul level and uses whole one-fifth packets',()=>{
  for(const[hero,level,packet]of[['angela',4,3],['hou-yi',4,3],['angela',15,6],['hou-yi',15,6]]){
    const f=fixture(hero,level);f.tick();assert.equal(f.p.mana,100+packet);
  }
  const f=fixture();f.tick();f.p.level=15;for(let i=0;i<16;i++)f.tick();assert.equal(f.p.mana,109);
});
test('NoEnergy Arthur never starts or receives a Magic recovery clock',()=>{
  const f=fixture('arthur');f.p.mana=0;for(let i=0;i<50;i++)f.tick();assert.equal(f.p.mana,0);assert.equal(f.state().requests,0);assert.equal(f.state().playerRemainingMs,null);
});
test('Action/render work and pause cannot advance the resource clock',()=>{
  const f=fixture();for(let i=0;i<20;i++){f.g.observeRenderDelta(.1);f.g.advanceActions(.066,66,true);}assert.equal(f.p.mana,100);
  f.tick();f.g.setPaused(true);for(let i=0;i<30;i++)f.tick();assert.equal(f.state().playerRemainingMs,1000);assert.equal(f.p.mana,103);
  f.g.setPaused(false);for(let i=0;i<16;i++)f.tick();assert.equal(f.p.mana,106);
});
test('dead actors consume positive countdown then hold it without mana gain until alive',()=>{
  const f=fixture();f.tick();f.p.dead=true;f.p.respawn=100;for(let i=0;i<20;i++)f.tick();assert.equal(f.p.mana,103);assert.equal(f.state().playerRemainingMs,-56);
  for(let i=0;i<10;i++)f.tick();assert.equal(f.state().playerRemainingMs,-56);assert.equal(f.state().requests,1);
  f.p.dead=false;f.tick();assert.equal(f.p.mana,106);assert.equal(f.state().playerRemainingMs,944);
});
test('ordinary setter bridge caps mana and records fractional conversion separately from fountain',()=>{
  const f=fixture();f.p.mana=100.75;f.tick();assert.equal(f.p.mana,103);
  const cap=fixture();cap.p.maxMana=102.75;cap.tick();assert.equal(cap.p.mana,102);
  const base=fixture();base.p.pos={...base.p.spawn};base.tick();assert.equal(base.p.mana,103);assert.equal(base.state().requests,1);assert.equal(base.state().playerRemainingMs,1000);
  for(let i=0;i<3;i++)base.tick();assert.equal(base.p.mana,103+Math.trunc(base.p.maxMana*.05));assert.equal(base.state().requests,1);
});
test('skill costs spend the same mana pool without restarting natural recovery',()=>{
  const f=fixture();f.tick();assert.equal(f.g.castSkill(0),true);assert.equal(f.p.mana,63);assert.equal(f.state().playerRemainingMs,1000);
  for(let i=0;i<16;i++)f.tick();assert.equal(f.p.mana,66);assert.equal(f.state().playerRemainingMs,944);
});
