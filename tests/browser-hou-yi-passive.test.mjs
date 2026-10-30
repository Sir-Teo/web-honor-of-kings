import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{BrowserHouYiPassive}from'./src/browser-hou-yi-passive';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,BrowserHouYiPassive,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:browser-hou-passive\n').toString('base64'));
function fixture(){const g=new Game('hou-yi');g.units=[g.player];g.player.pos={x:1000,y:800};g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};const p=g.movementRawPosition(g.player.pos),t=g.createUnit('hero','red',sourceToSimulation({x:(p.x+1000)/1000,z:p.z/1000}),{heroId:'angela',hp:10000,maxHp:10000,armor:0});return{g,t};}
test('ordinary third accepted main hit installs strengthened state with200raw per layer',()=>{
 const{g}=fixture();for(let i=1;i<=3;i++){g.applyHouYiPassiveHit(g.player,'ordinary-main',66);assert.equal(g.player.attackStacks,i);assert.equal(g.preparedHeroAttackSpeedRaw(g.player),1000+200*i);assert.equal(g.houYiStrengthened(g.player),i===3);}
 const state=g.houYiPassives.get(g.player);assert.equal(state.state.effects.filter(e=>e.combineId===169920).length,1);assert.equal(state.state.effects.filter(e=>e.combineId===169900).length,1);assert.equal(g.player.stackTime,2.934);
});
test('exact3000 remains active; requested3001 removesAS immediately and defers only itsown113 stop',()=>{
 const p=new BrowserHouYiPassive();for(let i=0;i<3;i++)p.accept('ordinary-main',66);p.advance(2934);assert.equal(p.snapshot().layers,3);assert.equal(p.snapshot().strengthened,true);assert.equal(p.presentation().stackSeconds,Number.EPSILON);
 p.advance(1);assert.equal(p.snapshot().layers,0);assert.equal(p.snapshot().strengthened,true);assert.equal(p.snapshot().pendingStopEffectIds.length,1);p.drain();assert.equal(p.snapshot().strengthened,false);assert.equal(p.state.effects.length,0);
});
test('replacement keeps old113 until drain and removes no newer context',()=>{
 const p=new BrowserHouYiPassive();for(let i=0;i<3;i++)p.accept('ordinary-main',66);const old=p.state.effects.find(e=>e.combineId===169900).id;p.accept('strengthened-main',33);
 assert.deepEqual(p.snapshot().pendingStopEffectIds,[old]);const current=p.state.effects.find(e=>e.combineId===169900&&!e.pendingStop).id;assert.notEqual(current,old);p.drain();assert.equal(p.snapshot().strengthened,true);assert.equal(p.state.effects.find(e=>e.combineId===169900).id,current);
});
test('S1 sidechecks refresh113 without refreshingAS; extras and unbuffed sides add no layers',()=>{
 const p=new BrowserHouYiPassive();for(let i=0;i<3;i++)p.accept('s1-normal-main',66);p.advance(200);const layer={...p.state.effects.find(e=>e.combineId===169920)};
 p.accept('s1-strengthened-side',16);assert.deepEqual(p.state.effects.find(e=>e.combineId===169920),layer);assert.ok(p.state.effects.some(e=>e.combineId===169900&&e.actionCurrentMs===16));
 const before=structuredClone(p.state);p.accept('s1-extra',16);p.accept('strengthened-side',16);assert.deepEqual(p.state,before);p.drain();assert.equal(p.snapshot().layers,3);
 const q=new BrowserHouYiPassive();q.accept('s1-strengthened-side',16);assert.equal(q.snapshot().layers,0);assert.equal(q.snapshot().strengthened,false);
});
test('zero-pass hit defers full registration untilpositive browser pass with no fabricated66ms',()=>{
 const p=new BrowserHouYiPassive();p.accept('ordinary-main',0);p.accept('ordinary-main',0);assert.equal(p.snapshot().layers,0);assert.equal(p.pendingZeroPassHits.length,2);p.advance(0);assert.equal(p.state.effects.length,0);
 p.advance(16);assert.equal(p.snapshot().layers,2);assert.equal(p.state.effects[0].actionCurrentMs,16);assert.equal(p.pendingZeroPassHits.length,0);p.advance(16);assert.equal(p.state.effects[0].actionCurrentMs,32);
 const{g}=fixture();g.applyHouYiPassiveHit(g.player,'ordinary-main',0);assert.equal(g.player.attackStacks,0);g.update(.016);assert.equal(g.player.attackStacks,1);assert.equal(g.houYiPassives.get(g.player).state.effects[0].actionCurrentMs,16);
});
test('ordinary native flight appliesSELF once even when a shield absorbsdamage',()=>{
 const{g,t}=fixture();t.shield=10000;const apply=g.applyDamageAmount.bind(g);let layersAtHurt;
 g.applyDamageAmount=(source,target,amount)=>{layersAtHurt=source.attackStacks;apply(source,target,amount);};
 g.basicAttack(g.player,t);g.updateProjectiles(.2,200);g.updateProjectiles(.1,100);assert.equal(layersAtHurt,1,'source SELF precedes target hurt');assert.equal(g.player.attackStacks,1);assert.equal(g.houYiPassives.get(g.player).state.effects[0].actionCurrentMs,100);assert.equal(t.hp,10000);g.updateProjectiles(.1,100);assert.equal(g.player.attackStacks,1);
});
test('Game strengthened/S1fallback projectiles carry distinct main/side/extra producers',()=>{
 const{g,t}=fixture();for(let i=0;i<3;i++)g.applyHouYiPassiveHit(g.player,'ordinary-main',16);g.basicAttack(g.player,t);assert.equal(g.projectiles.length,0);assert.equal(g.houYiStrengthenedCasts.length,1);
 g.projectiles=[];g.player.volley=5;const other=g.createUnit('hero','red',{x:t.pos.x+5,y:t.pos.y},{heroId:'arthur',hp:10000,maxHp:10000});g.basicAttack(g.player,t);assert.deepEqual(g.projectiles.map(p=>p.houYiHitProducer),['s1-strengthened-main','s1-strengthened-side','s1-strengthened-side','s1-extra']);assert.ok(other);
 const layerId=g.houYiPassives.get(g.player).state.effects.find(e=>e.combineId===169920).id;g.resolveProjectileHit(g.projectiles[1],g.player,t,true,16);assert.equal(g.player.attackStacks,3);assert.equal(g.houYiPassives.get(g.player).state.effects.find(e=>e.combineId===169920).id,layerId);
});
test('pause freezes source buffclocks and browserrespawn clears source context state',()=>{
 const{g}=fixture();g.applyHouYiPassiveHit(g.player,'ordinary-main',16);g.paused=true;g.update(.04);assert.equal(g.houYiPassives.get(g.player).state.effects[0].actionCurrentMs,16);
 g.paused=false;g.units=[g.player];g.update(.016);assert.equal(g.houYiPassives.get(g.player).state.effects[0].actionCurrentMs,32);g.player.dead=true;g.player.respawn=0;g.update(.001);assert.equal(g.houYiPassives.has(g.player),false);assert.equal(g.player.attackStacks,0);
});
