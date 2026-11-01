import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{BrowserJungleCamps}from'./src/browser-jungle-camps';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:jungle-game-integration-tests\n').toString('base64'));
const camps=new api.BrowserJungleCamps();camps.advanceTo(100000);const spawns=camps.advanceTo(104000);
function fixture(key='266008:1',spawn=spawns.find(s=>s.plan.member.configuredKey===key)){
 const g=new api.Game('hou-yi');g.units=[g.player];g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 g.updatePlayer=()=>{};g.updateBot=()=>{};g.advanceHeroRegeneration=()=>{};g.spawnBrowserJungleMonster(spawn);
 const m=g.units.find(u=>u.nativeJungleSpawnId===spawn.id),raw=g.arthurUltimateRawPosition(m);
 g.player.pos=api.sourceToSimulation({x:raw.x/1000,z:(raw.z+2000)/1000});g.player.nativeElevation=raw.y/1000;
 // Respawn outside combat/fountain while retaining a valid native raw point.
 g.player.spawn=api.sourceToSimulation({x:0,z:50});
 g.player.hp=g.player.maxHp=1e6;g.player.armor=0;return{g,m,raw};
}
function step(g,n=1){for(let i=0;i<n;i++){g.updateNativeLogic(66);g.updateNativeActors(66);}}
const view=g=>g.renderState().jungleAttacks;

test('Jaguar requests an attack without immediate HP or animation writes; query and damage use separate passes',()=>{
 const{g,m}=fixture();g.basicAttack(m,g.player);assert.equal(g.player.hp,1e6);assert.equal(m.animationName,'');assert.equal(view(g).roots[0].localMs,0);
 step(g,1);assert.equal(m.animationName,'Atk1');assert.equal(view(g).roots[0].localMs,66);assert.equal(g.player.hp,1e6);
 step(g,3);assert.equal(view(g).boxWorkers,1);assert.equal(view(g).damageChildren.length,1);assert.equal(view(g).damageRequests,0);assert.equal(g.player.hp,1e6);
 step(g);assert.equal(g.player.hp,1e6-m.attack);assert.equal(view(g).latestDamage.combineId,20630);assert.equal(view(g).latestDamage.functionIndex,0);
 step(g,10);assert.equal(view(g).damageRequests,1,'the source per-target query does not become continuous instant hits');
});

test('frozen actor2 box can miss a moved target and does not retry when it returns',()=>{
 const{g,m,raw}=fixture();g.basicAttack(m,g.player);step(g,3);
 g.player.pos=api.sourceToSimulation({x:raw.x/1000,z:(raw.z+10000)/1000});step(g);assert.equal(view(g).boxAcceptedTargets,0);
 g.player.pos=api.sourceToSimulation({x:raw.x/1000,z:(raw.z+2000)/1000});step(g,8);assert.equal(view(g).damageRequests,0);assert.equal(g.player.hp,1e6);
});

test('source box enumerates two configured hero spheres instead of damaging only the aggro target',()=>{
 const{g,m,raw}=fixture();const other=g.createUnit('hero','red',api.sourceToSimulation({x:(raw.x+1000)/1000,z:(raw.z+1800)/1000}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,spawn:{x:-1e9,y:-1e9}});
 g.basicAttack(m,g.player);step(g,5);assert.equal(view(g).boxAcceptedTargets,2);assert.equal(view(g).damageRequests,2);assert.equal(other.hp,10000-m.attack);assert.equal(g.player.hp,1e6-m.attack);
});

test('direct golem hits retain the accepted target even after it moves and a nearer hero appears',()=>{
 const{g,m,raw}=fixture('266010:1');g.basicAttack(m,g.player);
 const other=g.createUnit('hero','red',api.sourceToSimulation({x:raw.x/1000,z:(raw.z+1000)/1000}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,spawn:{x:-1e9,y:-1e9}});
 g.player.pos=api.sourceToSimulation({x:raw.x/1000,z:(raw.z+10000)/1000});step(g,5);assert.equal(g.player.hp,1e6);step(g);
 assert.equal(g.player.hp,1e6-m.attack);assert.equal(other.hp,10000);assert.equal(view(g).latestDamage.targetId,g.player.id);
});

test('Lizard release, child flight and damage are independently delayed and source death retains released credit',()=>{
 const{g,m,raw}=fixture('266023:1');g.player.pos=api.sourceToSimulation({x:raw.x/1000,z:(raw.z+5000)/1000});g.basicAttack(m,g.player);
 step(g,4);assert.equal(view(g).projectileBirths,0);step(g);assert.equal(view(g).projectileBirths,1);assert.equal(view(g).projectilePositions[0].childLocalMs,0);assert.equal(view(g).damageRequests,0);
 g.killUnit(g.player,m);const hp=g.player.hp;step(g);assert.equal(g.units.includes(m),false);assert.equal(g.retiredJungleSources.size,1);assert.ok(view(g).projectilePositions[0].childLocalMs>0);
 step(g,8);assert.equal(view(g).damageRequests,1);assert.ok(g.player.hp<hp);assert.equal(view(g).latestDamage.sourceId,m.id);assert.equal(view(g).projectilePositions.length,0);
 step(g,22);assert.equal(g.retiredJungleSources.size,0);
});

test('source death before release cancels its root and removes its control/geometry state',()=>{
 const{g,m}=fixture('266023:1');g.basicAttack(m,g.player);step(g,2);g.killUnit(g.player,m);step(g,10);
 assert.equal(view(g).projectileBirths,0);assert.equal(view(g).damageRequests,0);assert.equal(view(g).roots.length,0);assert.equal(g.jungleRootPoses.size,0);assert.equal(g.retiredJungleSources.size,0);
});

test('old target life cannot redirect a released projectile into its respawned hero',()=>{
 const{g,m,raw}=fixture('266023:1');g.player.pos=api.sourceToSimulation({x:raw.x/1000,z:(raw.z+5000)/1000});const oldLife=g.jungleLifeId(g.player);
 g.basicAttack(m,g.player);step(g,5);g.killUnit(m,g.player);g.player.respawn=0;step(g);assert.equal(g.player.dead,false);assert.notEqual(g.jungleLifeId(g.player),oldLife);
 step(g,12);assert.equal(view(g).damageRequests,0);assert.equal(view(g).projectilePositions.length,0);
});

test('source control windows block pursuit while the current root remains independent of the selected next slot',()=>{
 const{g,m}=fixture();g.basicAttack(m,g.player);step(g);const before={...m.pos};g.moveUniform(m,{x:m.pos.x+500,y:m.pos.y},66);assert.deepEqual(m.pos,before);
 step(g,7);assert.equal(view(g).actorLives[0].forbidMove,false);g.moveUniform(m,{x:m.pos.x+500,y:m.pos.y},66);assert.notDeepEqual(m.pos,before);
 step(g,12);assert.equal(view(g).roots[0].skillId,20630);assert.equal(view(g).slots[0].selectedSkill,20631);assert.equal(g.basicCooldownReady(m),false);
 step(g,3);assert.equal(view(g).roots.length,0);assert.equal(g.basicCooldownReady(m),true);g.basicAttack(m,g.player);assert.equal(view(g).roots[0].skillId,20631);
});

test('blue golem has all three stages and the third Tick0 selects the next slot without replacing its running root',()=>{
 const{g,m}=fixture('266010:1');let stages=[];
 for(let i=0;i<3;i++){g.basicAttack(m,g.player);stages.push(view(g).roots[0].skillId);if(i<2)step(g,23);}
 assert.deepEqual(stages,[20660,20661,20664]);const hp=g.player.hp;step(g);assert.equal(view(g).slots[0].selectedSkill,20660);assert.equal(view(g).roots[0].skillId,20664);
 step(g,9);assert.equal(g.player.hp,hp);step(g,2);assert.equal(g.player.hp,hp-2*m.attack);assert.equal(view(g).latestDamage.combineId,20730);
});

test('pause freezes root/flight/damage and slot clocks; a deferred actor flush cannot advance Action time twice',()=>{
 const{g,m}=fixture('266052:1');g.basicAttack(m,g.player);step(g,9);const before=view(g);g.setPaused(true);step(g,20);assert.deepEqual(view(g),before);
 g.setPaused(false);g.updateNativeLogic(66);const ms=view(g).roots[0].localMs;g.setPaused(true);g.updateNativeActors(66);assert.equal(view(g).roots[0].localMs,ms);
});

test('every one of the20 selected ordinary members reaches its own non-instant physical attack path',()=>{
 assert.equal(spawns.length,20);
 for(const spawn of spawns){const{g,m}=fixture(spawn.plan.member.configuredKey,spawn);g.basicAttack(m,g.player);assert.equal(view(g).damageRequests,0,spawn.plan.member.configuredKey);step(g,20);
  assert.equal(view(g).acceptedRoots,1);assert.equal(view(g).damageRequests,1,spawn.plan.member.configuredKey);assert.ok(g.player.hp<1e6,spawn.plan.member.configuredKey);
  assert.equal(view(g).policy.nativeRatesCertified,false);assert.equal(view(g).nativeAiAndCadenceComplete,false);
 }
});

test('unconfigured legacy fixture monsters retain their separate generic attack seam',()=>{
 const{g}=fixture();g.units=[g.player];const m=g.createUnit('monster','neutral',{...g.player.pos},{attack:42});g.basicAttack(m,g.player);assert.ok(g.player.hp<1e6);assert.equal(view(g).acceptedRoots,0);
});

test('followup root1254/child792 agrees with the frozen native program clock pair without claiming HP or parentage parity',()=>{
 const{g,m}=fixture();g.basicAttack(m,g.player);step(g,23);g.basicAttack(m,g.player);step(g,19);
 const v=view(g),root=v.roots[0],child=v.damageClocks.find(c=>c.rootId===root.rootId);
 assert.equal(root.skillId,20631);assert.equal(root.localMs,1254);assert.equal(child.combineId,20630);assert.equal(child.localMs,792);assert.equal(child.selectedFunctionIndex,0);
});

test('Bluebird206001 enters on its own next pass, applies5percent additively and gives11002 an independent deferred clock',()=>{
 const{g,m}=fixture('266052:1');g.player.itemMoveSpeedBasisRaw=2000;const before=g.movementPropertyRaw(g.player);
 g.basicAttack(m,g.player);step(g,8);assert.equal(view(g).slowBirths,1);assert.equal(view(g).slowEnters,0);assert.equal(g.movementPropertyRaw(g.player),before);
 step(g);assert.equal(view(g).slows[0].appliedPercentRaw,500);assert.equal(g.movementPropertyRaw(g.player),Math.trunc(g.player.speed*11500/10000));
 assert.equal(view(g).auxiliaryAdds,1);assert.equal(g.houYiUltimateAuxiliary.length,1);assert.equal(g.houYiUltimateAuxiliary[0].clock.requestedMs,0);
 step(g);assert.equal(g.houYiUltimateAuxiliary[0].clock.requestedMs,66);assert.equal(g.houYiUltimateAuxiliary[0].clock.particleEntered,true);
 step(g,29);assert.equal(view(g).slows.length,0);assert.equal(g.movementPropertyRaw(g.player),before);assert.equal(view(g).auxiliaryRemoves,1);assert.equal(g.houYiUltimateAuxiliary.length,0);
});

test('successive source Bluebird hits replace complete contexts and cycle slow layers1→2→3→1',()=>{
 const{g,m}=fixture('266052:1');const layers=[];
 for(let i=0;i<4;i++){assert.equal(g.basicCooldownReady(m),true);g.basicAttack(m,g.player);step(g,10);layers.push(view(g).slows[0].layers);assert.equal(view(g).slows[0].appliedPercentRaw,500*layers.at(-1));step(g,15);}
 assert.deepEqual(layers,[1,2,3,1]);assert.equal(view(g).slowReplacements,3);assert.equal(view(g).auxiliaryAdds,4);assert.equal(view(g).auxiliaryRemoves,3);
});

test('nominal status equality2000 stays live and the next positive update restores its saved contribution',()=>{
 const{g,m}=fixture('266052:1');const base=g.movementPropertyRaw(g.player);g.acceptJungleProjectileSlow(g.jungleLifeId(m),g.jungleLifeId(g.player));
 for(let i=0;i<2;i++){g.updateNativeLogic(1000);g.updateNativeActors(1000);}assert.equal(view(g).slows[0].localMs,2000);assert.equal(view(g).slowLeaves,0);
 g.updateNativeLogic(1);g.updateNativeActors(1);assert.equal(view(g).slows.length,0);assert.equal(view(g).slowLeaves,1);assert.equal(g.movementPropertyRaw(g.player),base);
});

test('suppression is sampled at entry and death removes both saved slow state and its auxiliary',()=>{
 const{g,m}=fixture('266052:1');const base=g.movementPropertyRaw(g.player);g.player.immune=1;g.acceptJungleProjectileSlow(g.jungleLifeId(m),g.jungleLifeId(g.player));step(g);
 assert.equal(view(g).slows[0].appliedPercentRaw,0);assert.equal(g.movementPropertyRaw(g.player),base);g.player.immune=0;step(g);assert.equal(view(g).slows[0].appliedPercentRaw,0);
 g.killUnit(m,g.player);assert.equal(view(g).slows.length,0);step(g);assert.equal(g.houYiUltimateAuxiliary.length,0);
});
