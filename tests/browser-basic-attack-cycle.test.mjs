import test from 'node:test';import assert from 'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
function fixture(hero){const g=new Game(hero);g.units=[g.player];g.player.pos={x:1000,y:800};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};const u=g.createUnit('hero','red',{x:1050,y:800},{heroId:'angela',hp:10000,maxHp:10000});return{g,u};}
test('ordinary accepted attacks select authored per-slot clip sequences',()=>{
 for(const[hero,expected]of[['angela',['Atk1','Atk2','Atk3','Atk1']],['arthur',['Atk1','Atk2','Atk1','Atk2']],['hou-yi',['Atk1','Atk2','Atk1','Atk2']]]){
  const{g,u}=fixture(hero),actual=[];for(let i=0;i<4;i++){g.basicAttack(g.player,u);actual.push(g.player.animationName);}assert.deepEqual(actual,expected);
 }
});
test('replacement resets strictly after source duration; accepted attacks refresh without waiting for hit',()=>{
 for(const[hero,ms]of[['angela',5000],['arthur',10000],['hou-yi',5000]]){
  const{g,u}=fixture(hero);g.basicAttack(g.player,u);assert.equal(g.basicReplacements.get(g.player).remainingMs,ms);
  g.advanceBasicReplacement(g.player,ms);g.basicAttack(g.player,u);assert.equal(g.player.animationName,'Atk2');assert.equal(g.basicReplacements.get(g.player).remainingMs,ms);
  g.advanceBasicReplacement(g.player,ms+1);g.basicAttack(g.player,u);assert.equal(g.player.animationName,'Atk1');
 }
});
test('rejected attacks preserve the selected slot and animation sequence',()=>{
 const{g,u}=fixture('angela');g.basicAttack(g.player,u);const seq=g.player.animationSequence,state=g.basicReplacements.get(g.player);
 g.player.stun=1;g.basicAttack(g.player,u);assert.equal(g.player.animationSequence,seq);assert.equal(g.basicReplacements.get(g.player),state);
 g.player.stun=0;g.basicAttack(g.player,u);assert.equal(g.player.animationName,'Atk2');
});
test('Game clock advances the replacement and pause freezes it',()=>{
 const{g,u}=fixture('angela');g.basicAttack(g.player,u);g.player.attackTimer=Infinity;g.paused=true;g.update(.04);assert.equal(g.basicReplacements.get(g.player).remainingMs,5000);
 g.paused=false;g.update(.04);assert.equal(g.basicReplacements.get(g.player).remainingMs,4960);
});
test('unbuffed strengthened roots keep their source cycle; replaced and nonhero fallbacks preserve it',()=>{
 const{g,u}=fixture('hou-yi');g.player.attackStacks=3;g.basicAttack(g.player,u);assert.equal(g.basicReplacements.get(g.player).selectedSkillId,16901);
 const selected=g.basicReplacements.get(g.player);g.player.attackStacks=0;g.player.volley=1;g.basicAttack(g.player,u);assert.equal(g.basicReplacements.get(g.player),selected);
 const a=fixture('arthur');a.g.player.charge=1;a.g.basicAttack(a.g.player,a.u);assert.equal(a.g.basicReplacements.has(a.g.player),false);
 const minion=g.createUnit('minion','blue',{x:1000,y:800});g.basicAttack(minion,u);assert.equal(g.basicReplacements.has(minion),false);assert.equal(minion.animationName,'Atk1');
});
