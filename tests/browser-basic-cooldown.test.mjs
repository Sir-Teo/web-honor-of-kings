import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
function fixture(hero='angela'){const g=new Game(hero);g.units=[g.player];g.player.pos=sourceToSimulation({x:-20,z:-20});g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};const p=g.movementRawPosition(g.player.pos),target=g.createUnit('hero','red',sourceToSimulation({x:(p.x+1000)/1000,z:p.z/1000}),{heroId:'arthur',hp:10000,maxHp:10000,armor:0});return{g,target};}
test('prepared level growth and default66 calculated-CD stage replace fixed hero intervals',()=>{
 for(const[hero,speeds,cds]of[['angela',[500,650,2600],[952,938,793]],['arthur',[0,100,1400],[1000,990,877]],['hou-yi',[1000,1200,3800],[863,848,688]]]){
  const{g,target}=fixture(hero);assert.equal(g.basicCooldownReady(g.player),true);assert.equal(g.player.attackTimer,0);
  for(const[i,level]of[1,2,15].entries()){g.player.level=level;assert.equal(g.preparedHeroAttackSpeedRaw(g.player),speeds[i]);g.basicAttack(g.player,target);const state=g.basicCooldowns.get(g.player);assert.equal(state.totalMs,cds[i]);assert.equal(state.remainingMs,cds[i]);assert.equal(state.cachedCalculatedMs,cds[i]);assert.equal(state.ready,false);}
 }
});
test('integer countdown readies on exactzero and has no overshoot carry into a new attack',()=>{
 const{g,target}=fixture();g.basicAttack(g.player,target);g.advanceBasicCooldown(g.player,951,.951);assert.equal(g.player.attackTimer,.001);assert.equal(g.basicCooldownReady(g.player),false);
 g.advanceBasicCooldown(g.player,1,.001);assert.equal(g.basicCooldownReady(g.player),true);assert.equal(g.player.attackTimer,0);
 g.advanceBasicCooldown(g.player,500,.5);assert.equal(g.basicCooldowns.get(g.player).remainingMs,0);g.basicAttack(g.player,target);assert.equal(g.basicCooldowns.get(g.player).remainingMs,952);
 g.advanceBasicCooldown(g.player,1200,1.2);g.basicAttack(g.player,target);assert.equal(g.basicCooldowns.get(g.player).remainingMs,952);
});
test('equipment AS enters exact source extra54 before caps, and future attacks use the changed total',()=>{
 const{g,target}=fixture();g.player.gold=10000;g.basicAttack(g.player,target);assert.equal(g.buyItem('11211'),true);assert.equal(g.player.itemAttackSpeedRaw,1500);assert.equal(g.preparedHeroAttackSpeedRaw(g.player),2000);
 assert.equal(g.basicCooldowns.get(g.player).remainingMs,952,'purchase does not rescale the running timer');g.advanceBasicCooldown(g.player,952,.952);g.basicAttack(g.player,target);assert.equal(g.basicCooldowns.get(g.player).totalMs,833);
 assert.equal(g.sellItem(0),true);assert.equal(g.player.itemAttackSpeedRaw,0);assert.equal(g.preparedHeroAttackSpeedRaw(g.player),500);
 g.player.itemAttackSpeedRaw=50000;assert.equal(g.preparedHeroAttackSpeedRaw(g.player),20000);g.basicAttack(g.player,target);assert.equal(g.basicCooldowns.get(g.player).totalMs,333);
});
test('source passive contribution uses200raw per supplied browser layer, separate from full native buff lifecycle',()=>{
 const{g,target}=fixture('hou-yi');for(const[layer,cd]of[[0,863],[1,848],[2,833],[3,818]]){g.player.attackStacks=layer;assert.equal(g.preparedHeroAttackSpeedRaw(g.player),1000+200*layer);g.basicAttack(g.player,target);assert.equal(g.basicCooldowns.get(g.player).totalMs,cd);}
});
test('ArthurS1 subtracts1000 from active basic CD and a strictnegative result readies it',()=>{
 const{g,target}=fixture('arthur');g.basicAttack(g.player,target);g.advanceBasicCooldown(g.player,400,.4);assert.equal(g.basicCooldownReady(g.player),false);
 assert.equal(g.castSkill(0),true);const state=g.basicCooldowns.get(g.player);assert.equal(state.remainingMs,0);assert.equal(state.totalMs,0);assert.equal(state.ready,true);assert.equal(state.cachedCalculatedMs,1000);assert.ok(g.player.charge>0);
});
test('ArthurS1 exactzero stays notready until countdown runs, so remaining0 alone cannot admit a same-pass attack',()=>{
 const{g,target}=fixture('arthur');g.basicAttack(g.player,target);const hp=target.hp;g.castSkill(0);assert.equal(g.player.attackTimer,0);assert.equal(g.basicCooldownReady(g.player),false);
 g.setInput({move:{x:0,y:0},aim:{x:1,y:0},pointerWorld:target.pos,attack:true});g.updatePlayer(0,0);assert.equal(target.hp,hp);assert.ok(g.player.charge>0);
 g.advanceBasicCooldown(g.player,0,0);assert.equal(g.basicCooldownReady(g.player),true);g.updatePlayer(0,0);assert.equal(g.player.charge,0);
 assert.equal(g.renderState().arthurCharged.pendingRoots,1,'ready gate accepts the charged root');assert.equal(target.hp,hp,'accepted request is separate from positive hurt tick');
 g.updateProjectiles(0,0);assert.equal(target.hp,hp);g.updateProjectiles(.001,1);assert.ok(target.hp<hp);
});
test('pause freezes cooldown and fractional Game deltas share integer carry with other logical systems',()=>{
 const{g,target}=fixture();g.basicAttack(g.player,target);g.paused=true;g.update(.04);assert.equal(g.basicCooldowns.get(g.player).remainingMs,952);
 g.paused=false;g.update(.0055);g.update(.0055);assert.equal(g.basicCooldowns.get(g.player).remainingMs,941);assert.equal(g.player.attackTimer,.941);
});
