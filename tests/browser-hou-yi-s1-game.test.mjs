import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export * from './src/browser-hou-yi-s1';export * from './src/browser-hou-yi-s1-flight';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{Game,sourceToSimulation,BrowserHouYiS1,prepareBrowserHouYiS1Action,createBrowserHouYiS1Flight,advanceBrowserHouYiS1Flight}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:hou-s1-game\n').toString('base64'));
function fixture(strong=false,distance=6000){
 const g=new Game('hou-yi');g.units=[g.player];g.player.pos={x:1000,y:800};g.player.attack=333;g.player.power=100;g.player.skillRanks[0]=3;g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.preparedHeroAttackSpeedRaw=()=>0;
 if(strong)for(let i=0;i<3;i++)g.applyHouYiPassiveHit(g.player,'ordinary-main',16);
 const p=g.movementRawPosition(g.player.pos),t=g.createUnit('hero','red',sourceToSimulation({x:(p.x+distance)/1000,z:p.z/1000}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0});g.enterHouYiVolley(g.player);return{g,t};
}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
test('accepted S1 selects actual16903, source range/CD and exact Spell1 curve/rate',()=>{
 const{g,t}=fixture();assert.equal(g.selectedBasicSkill(g.player),16903);assert.equal(g.basicSearchRangeRaw(g.player),8250);assert.equal(g.calculatedBasicCooldownMs(g.player,16903),950);
 g.basicAttack(g.player,t);assert.equal(g.player.basicAnimation.skillId,16903);assert.equal(g.player.animationName,'Spell1');assert.equal(g.player.basicAnimation.clipSha256,'6f6b7b4593037f309959334b2b4dbf111f19de01c216b309bd61477899eeef5a');
 assert.equal(g.player.basicAnimation.speed,Math.fround(1.133333444595337));assert.equal(prepareBrowserHouYiS1Action(4300,true).rate.numerator,14300n);assert.equal(g.basicReplacements.has(g.player),false);
});
test('four-second equality remains active; restore uses saved16901 with reset timer and CURRENT cooldown',()=>{
 const g=new Game('hou-yi');g.units=[g.player];const t=g.createUnit('hero','red',{x:g.player.pos.x+10,y:g.player.pos.y},{heroId:'angela'});g.basicAttack(g.player,t);assert.equal(g.selectedBasicSkill(g.player),16901);
 g.enterHouYiVolley(g.player);assert.equal(g.basicReplacements.has(g.player),false);g.advanceHouYiVolley(g.player,4000);assert.equal(g.selectedBasicSkill(g.player),16903);assert.ok(g.player.volley>0);
 g.basicCooldowns.set(g.player,{remainingMs:321,totalMs:777,cachedCalculatedMs:555,ready:false});g.advanceHouYiVolley(g.player,1);
 assert.equal(g.selectedBasicSkill(g.player),16901);assert.equal(g.player.volley,0);assert.equal(g.basicReplacements.has(g.player),false);assert.deepEqual(g.basicCooldowns.get(g.player),{remainingMs:321,totalMs:777,cachedCalculatedMs:g.calculatedBasicCooldownMs(g.player,16901),ready:false});
 g.advanceBasicReplacement(g.player,10000);assert.equal(g.selectedBasicSkill(g.player),16901,'old 5s timer is not resurrected');g.basicAttack(g.player,t);assert.equal(g.selectedBasicSkill(g.player),16900);assert.equal(g.houYiVolleys.has(g.player),false);
});
test('counted overlapping entries restore only after final strict crossing',()=>{
 const s=new BrowserHouYiS1(16901);s.enter();s.advance(1000);s.enter();assert.equal(s.identity.count,2);s.advance(3001);assert.equal(s.identity.count,1);assert.equal(s.identity.currentSkillId,16903);assert.equal(s.remainingMs,999);
 assert.equal(s.advance(999),null);assert.equal(s.active,true);assert.equal(s.advance(1),16901);assert.equal(s.active,false);
});
test('normal root waits strictly beyond200, then immediate main consumes full release-frame delta',()=>{
 const{g,t}=fixture();g.basicAttack(g.player,t);frame(g,200);assert.equal(g.projectiles.length,0);frame(g,1);assert.equal(g.projectiles.length,1);const p=g.projectiles[0];assert.equal(p.nativeHouYiS1.childMs,1);assert.equal(p.nativeHouYiS1.childIndex,0);assert.equal(p.nativeHouYiS1Pending,undefined);
 const q=fixture();q.g.basicAttack(q.g.player,q.t);frame(q.g,201);assert.equal(q.g.projectiles[0].nativeHouYiS1.childMs,201,'no second full-frame tick in same pass');
});
test('strengthened wrapper creates children inline; movement waits next positive pass and side delays132/264',()=>{
 const{g,t}=fixture(true,12000);g.basicAttack(g.player,t);frame(g,201);const ps=[...g.projectiles];assert.equal(ps.length,3);assert.deepEqual(ps.map(p=>p.nativeHouYiS1Pending.childIndex),[1,2,3]);assert.ok(ps.every(p=>!p.nativeHouYiS1));frame(g,0);assert.ok(ps.every(p=>!p.nativeHouYiS1));
 frame(g,132);assert.deepEqual(ps.map(p=>p.nativeHouYiS1.entered),[true,false,false]);frame(g,1);assert.equal(ps[1].nativeHouYiS1.velocityRaw,12050);frame(g,131);assert.equal(ps[2].nativeHouYiS1.entered,false);frame(g,1);assert.equal(ps[2].nativeHouYiS1.velocityRaw,12050);
});
test('normal main preserves separate physical/magic packets and only its accepted SELF refresh',()=>{
 const{g,t}=fixture();g.basicAttack(g.player,t);frame(g,201);const p=g.projectiles[0];for(let i=0;i<20;i++)frame(g,33);
 assert.equal(t.hp,9604);assert.deepEqual(p.nativeHouYiImpactRequests,[{combineId:169020,rawNormalAmount:389,damageType:0},{combineId:169021,rawNormalAmount:7,damageType:1,param15Raw:10}]);assert.equal(g.player.attackStacks,1);
});
test('function113 main selection reads release-time map rather than root-entry animation condition',()=>{
 const{g,t}=fixture(true);g.basicAttack(g.player,t);g.houYiPassives.get(g.player).advance(3001);g.houYiPassives.get(g.player).drain();g.syncHouYiPassive(g.player);frame(g,201);
 assert.equal(g.projectiles.length,1);assert.equal(g.projectiles[0].nativeHouYiS1.childIndex,0);
 const q=fixture();q.g.basicAttack(q.g.player,q.t);for(let i=0;i<3;i++)q.g.applyHouYiPassiveHit(q.g.player,'ordinary-main',16);frame(q.g,201);assert.equal(q.g.projectiles.length,3);assert.ok(q.g.projectiles.every(p=>p.nativeHouYiS1Pending));
});
test('strengthened main/side amounts divide after summed terms and sides do not add passive layers',()=>{
 const{g,t}=fixture(true);g.basicAttack(g.player,t);frame(g,201);const ps=[...g.projectiles];for(let i=0;i<24;i++)frame(g,33);
 assert.equal(t.hp,9526);assert.deepEqual(ps.map(p=>p.nativeHouYiImpactRequests[0]),[{combineId:169040,rawNormalAmount:155,damageType:0},{combineId:169042,rawNormalAmount:155,damageType:0},{combineId:169042,rawNormalAmount:155,damageType:0}]);assert.ok(ps.every(p=>p.nativeHouYiImpactRequests[1].combineId===169041));assert.equal(g.houYiPassives.get(g.player).state.nextBrowserEffectId,9,'main refreshes layer+check; each side check creates only113');assert.equal(g.houYiPassives.get(g.player).state.effects.filter(e=>e.combineId===169920).length,1);
});
test('stable victim is not intercepted; source death after release survives while target loss cancels',()=>{
 const{g,t}=fixture(false,8000);g.basicAttack(g.player,t);frame(g,201);const p=g.projectiles[0];const raw=g.movementRawPosition(g.player.pos);const bystander=g.createUnit('hero','red',sourceToSimulation({x:(raw.x+4000)/1000,z:raw.z/1000}),{heroId:'arthur',hp:10000,maxHp:10000});g.player.dead=true;for(let i=0;i<24;i++)frame(g,33);assert.equal(t.hp,9604);assert.equal(bystander.hp,10000);assert.equal(p.nativeHouYiS1.hitConsumed,true);
 const q=fixture();q.g.basicAttack(q.g.player,q.t);frame(q.g,201);q.t.dead=true;frame(q.g,16);assert.equal(q.g.projectiles.length,0);
});
test('expiry/pause do not rewrite accepted in-flight attack; extras remain explicitly separate proxy',()=>{
 const{g,t}=fixture(true);g.basicAttack(g.player,t);g.paused=true;g.update(.04);assert.equal(g.houYiS1Casts[0].rootMs,0);assert.equal(g.houYiVolleys.get(g.player).remainingMs,4000);g.paused=false;g.advanceHouYiVolley(g.player,4001);frame(g,201);assert.equal(g.projectiles.length,3);
 const q=fixture(false,2000);const emitted=[];const fire=q.g.fireProjectile.bind(q.g);q.g.fireProjectile=(...args)=>{emitted.push(args[3]);return fire(...args);};const other=q.g.createUnit('hero','red',{x:q.t.pos.x+5,y:q.t.pos.y},{heroId:'arthur',hp:10000,maxHp:10000});q.g.basicAttack(q.g.player,q.t);frame(q.g,201);assert.equal(emitted.filter(p=>p.houYiHitProducer==='s1-extra').length,1);assert.ok(other);
});
test('flight ends exactly once and does not catch up an already missed movement window',()=>{
 const f=createBrowserHouYiS1Flight(2,1,{x:0,y:0,z:0});assert.equal(advanceBrowserHouYiS1Flight(f,3069,{x:1000,y:0,z:0},true),null);assert.equal(f.left,true);assert.equal(f.hitConsumed,false);
 const n=createBrowserHouYiS1Flight(0,1,{x:0,y:0,z:0});assert.equal(advanceBrowserHouYiS1Flight(n,100,{x:1000,y:0,z:0},false),null);assert.equal(n.hitConsumed,true);assert.equal(advanceBrowserHouYiS1Flight(n,100,{x:1000,y:0,z:0},true),null);
});
