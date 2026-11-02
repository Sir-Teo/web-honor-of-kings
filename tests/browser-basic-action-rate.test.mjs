import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{prepareBrowserBasicAction}from'./src/browser-basic-action';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,prepareBrowserBasicAction,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
function fixture(hero='angela'){
 const g=new Game(hero);g.units=[g.player];g.player.pos={x:1000,y:800};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 const pos=g.movementRawPosition(g.player.pos),t=g.createUnit('hero','red',sourceToSimulation({x:(pos.x+6000)/1000,z:pos.z/1000}),{heroId:'arthur',hp:10000,maxHp:10000,armor:0});return{g,t};
}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
test('baseline source AS shortens authored200ms release without changing authored threshold',()=>{
 for(const[hero,first,last,local]of[['angela',190,1,199],['hou-yi',181,1,199]]){
  const{g,t}=fixture(hero);g.basicAttack(g.player,t);frame(g,first);assert.equal(g.projectiles.length,0);assert.equal(g.ordinaryBasicCasts[0].rootMs,local);
  frame(g,last);assert.equal(g.ordinaryBasicCasts[0].rootMs,200);assert.equal(g.projectiles.length,0);frame(g,1);assert.equal(g.ordinaryBasicCasts.length,1);assert.equal(g.ordinaryBasicCasts[0].released,true);assert.equal(g.projectiles.length,1);assert.ok(g.projectiles[0].nativeBasicPending);
 }
});
test('root integer step loses fractions each pass and never borrows Game global carry',()=>{
 const{g,t}=fixture();g.player.itemAttackSpeedRaw=4500;g.basicAttack(g.player,t);
 for(let i=0;i<199;i++)frame(g,1);assert.equal(g.ordinaryBasicCasts[0].rootMs,199);assert.equal(g.projectiles.length,0);frame(g,1);assert.equal(g.projectiles.length,0);frame(g,1);assert.equal(g.projectiles.length,1);
 const other=fixture();other.g.player.itemAttackSpeedRaw=4500;other.g.basicAttack(other.g.player,other.t);frame(other.g,134);assert.equal(other.g.projectiles.length,1);
});
test('new equipment changes future root rate; a pending action keeps its installed snapshot',()=>{
 const{g,t}=fixture();g.basicAttack(g.player,t);const old=g.ordinaryBasicCasts[0];assert.equal(old.rate.numerator,10500n);
 g.player.gold=10000;g.buyItem('11211');assert.equal(g.preparedHeroAttackSpeedRaw(g.player),2000);frame(g,100);assert.equal(old.rootMs,105);
 g.basicAttack(g.player,t);assert.equal(g.ordinaryBasicCasts[1].rate.numerator,12000n);frame(g,80);assert.equal(old.rootMs,189);assert.equal(g.ordinaryBasicCasts[1].rootMs,96);
});
test('ordinary child uses its independent unit clock even after an accelerated parent and later stat changes',()=>{
 const{g,t}=fixture('hou-yi');g.player.itemAttackSpeedRaw=19000;g.basicAttack(g.player,t);frame(g,67);assert.equal(g.projectiles.length,1);
 const p=g.projectiles[0];frame(g,0);assert.ok(p.nativeBasicPending);frame(g,1);const birth={...p.nativeBasic.positionRaw};g.player.itemAttackSpeedRaw=0;frame(g,100);
 assert.equal(p.nativeBasic.childMs,101);const now=p.nativeBasic.positionRaw;assert.ok(Math.abs(Math.hypot(now.x-birth.x,now.y-birth.y,now.z-birth.z)-1800)<2);
});
test('all ordinary source cycle clips get legacy duration normalization while Arthur keeps nonlegacy speed',()=>{
 for(const[id,length,event]of[[14200,1.2000000476837158,1166],[14201,1.2000000476837158,1166],[14202,1.2000000476837158,1233],[16900,1.133333444595337,1000],[16901,1.133333444595337,1000]]){
  const result=prepareBrowserBasicAction(id,4300);assert.equal(result.animation.clipLengthSeconds,length);assert.equal(result.animation.speed,Math.fround(Math.fround(1.43)*Math.fround(Math.fround(length)/Math.fround(Math.fround(event)*Math.fround(.001)))));
 }
 for(const id of[16600,16601])assert.equal(prepareBrowserBasicAction(id,4300).animation.speed,Math.fround(1.43));
 const{g,t}=fixture();g.basicAttack(g.player,t);const first=g.player.basicAnimation;g.basicAttack(g.player,t);assert.equal(first.clipName,'Atk1');assert.equal(g.player.basicAnimation.clipName,'Atk2');
});
test('charged fallback excludes ordinary animation while unbuffed strengthened uses its root event',()=>{
 const{g,t}=fixture('arthur');g.basicAttack(g.player,t);assert.ok(g.player.basicAnimation);g.player.charge=3;g.basicAttack(g.player,t);assert.equal(g.player.basicAnimation,undefined);
 const h=fixture('hou-yi');h.g.player.attackStacks=3;h.g.basicAttack(h.g.player,h.t);assert.equal(h.g.player.basicAnimation.skillId,16900);assert.equal(h.g.ordinaryBasicCasts.length,0);assert.equal(h.g.houYiStrengthenedCasts.length,1);
});
test('pause freezes root clock while unpaused source rate remains installed',()=>{
 const{g,t}=fixture();g.basicAttack(g.player,t);g.paused=true;g.update(.04);assert.equal(g.ordinaryBasicCasts[0].rootMs,0);
 g.paused=false;frame(g,66);assert.equal(g.ordinaryBasicCasts[0].rootMs,69);
});
