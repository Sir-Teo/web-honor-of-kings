import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{Game,sourceToSimulation}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:hou-extra-game\n').toString('base64'));
function fixture(strong=false){
 const g=new Game('hou-yi');g.units=[g.player];g.player.pos={x:1000,y:800};g.player.attack=333;g.player.power=100;g.player.skillRanks[0]=3;g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.preparedHeroAttackSpeedRaw=()=>0;
 if(strong)for(let i=0;i<3;i++)g.applyHouYiPassiveHit(g.player,'ordinary-main',16);
 const raw=g.movementRawPosition(g.player.pos);const enemy=(dx,dz,options={})=>g.createUnit('hero','red',sourceToSimulation({x:(raw.x+dx)/1000,z:(raw.z+dz)/1000}),{heroId:'angela',hp:10000,maxHp:10000,armor:0,magicArmor:0,...options});
 const main=enemy(0,6000),emitted=[],fire=g.fireProjectile.bind(g);g.fireProjectile=(...args)=>{fire(...args);emitted.push(g.projectiles.at(-1));};g.enterHouYiVolley(g.player);return{g,main,enemy,emitted};
}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms),extras=q=>q.emitted.filter(p=>p.nativeHouYiExtraProgram);
test('extra query enters at200 before strict main release and immediately advances normal curved child by full frame',()=>{
 const q=fixture(),side=q.enemy(2000,4000);q.g.basicAttack(q.g.player,q.main);frame(q.g,200);assert.equal(q.emitted.filter(p=>p.nativeHouYiS1||p.nativeHouYiS1Pending).length,0);assert.equal(extras(q).length,1);
 assert.equal(q.g.renderState().combat.s1ExtraEmissions,1);const p=extras(q)[0];assert.equal(p.nativeHouYiExtraProgram,'a4b12');assert.equal(p.nativeHouYiExtra.targetId,side.id);assert.equal(p.nativeHouYiExtra.childMs,200);assert.equal(p.nativeHouYiExtra.prepared.controlXRaw,-3000);assert.equal(p.nativeHouYiExtraPending,undefined);
 frame(q.g,1);assert.equal(q.emitted.filter(p=>p.nativeHouYiS1||p.nativeHouYiS1Pending).length,1);assert.equal(extras(q).length,1);
});
test('source sector excludes behind, far, vertical and organs/currentvictim; valid side sphere is accepted',()=>{
 const q=fixture();const side=q.enemy(3000,1000);q.enemy(0,-2500);q.enemy(0,10000);q.enemy(0,3000,{nativeElevation:10});
 q.g.createUnit('tower','red',sourceToSimulation({x:q.g.movementRawPosition(q.g.player.pos).x/1000,z:q.g.movementRawPosition(q.g.player.pos).z/1000+3}),{nativeConfigId:9600003});
 q.g.basicAttack(q.g.player,q.main);frame(q.g,201);assert.deepEqual(extras(q).map(p=>p.nativeHouYiExtra.targetId),[side.id]);
});
test('three candidates use explicit browser RNG cyclic pair in list order, not nearest distance',()=>{
 const q=fixture(),a=q.enemy(-2500,4500),b=q.enemy(0,2000),c=q.enemy(2500,4500);q.g.basicAttack(q.g.player,q.main);const old=Math.random;try{Math.random=()=>.99;frame(q.g,201);}finally{Math.random=old;}
 assert.deepEqual(extras(q).map(p=>p.nativeHouYiExtra.targetId),[c.id,a.id]);assert.deepEqual(extras(q).map(p=>p.nativeHouYiExtraProgram),['a4b12','a4b11']);assert.equal(b.hp,10000);
});
test('normal extra uses169030+169031 packets, stable victim and NO passive SELF',()=>{
 const q=fixture(),side=q.enemy(2000,4000);q.g.basicAttack(q.g.player,q.main);frame(q.g,200);const p=extras(q)[0];const before=q.g.player.attackStacks;
 // No main is released in this isolated sequence: remove the surviving root.
 q.g.houYiS1Casts=[];for(let i=0;i<20;i++)frame(q.g,33);
 assert.equal(side.hp,9803);assert.equal(q.main.hp,10000);assert.equal(q.g.player.attackStacks,before);assert.deepEqual(p.nativeHouYiImpactRequests,[{combineId:169030,rawNormalAmount:194,damageType:0},{combineId:169031,rawNormalAmount:3,damageType:1,param15Raw:10}]);
});
test('strengthened wrapper children have strict0/100/200 ticks and TRUE immediate execution, independently from main',()=>{
 const q=fixture(true);q.enemy(2500,4500);q.g.basicAttack(q.g.player,q.main);frame(q.g,199);frame(q.g,1);
 assert.deepEqual(extras(q).map(p=>p.nativeHouYiExtraProgram),['a4b12s1']);assert.equal(extras(q)[0].nativeHouYiExtra.childMs,1);assert.equal(extras(q)[0].nativeHouYiExtra.prepared.speedRaw,14000);
 frame(q.g,99);assert.equal(extras(q).length,1,'wrapper100 equality does not emit second');frame(q.g,1);assert.equal(extras(q)[1].nativeHouYiExtraProgram,'a4b12s2');assert.equal(extras(q)[1].nativeHouYiExtra.childMs,1);
 frame(q.g,99);assert.equal(extras(q).length,2);frame(q.g,1);assert.equal(extras(q)[2].nativeHouYiExtraProgram,'a4b12s3');assert.equal(extras(q)[2].nativeHouYiExtra.childMs,1);
});
test('a large immediate wrapper update admits all passed ticks with FULL current delta, once per child',()=>{
 const q=fixture(true);q.enemy(2500,4500);q.g.basicAttack(q.g.player,q.main);frame(q.g,201);
 assert.deepEqual(extras(q).map(p=>p.nativeHouYiExtraProgram),['a4b12s1','a4b12s2','a4b12s3']);assert.deepEqual(extras(q).map(p=>p.nativeHouYiExtra.childMs),[201,201,201]);frame(q.g,0);assert.equal(extras(q).length,3);
});
test('strengthened extras each have169050 physical only, no magic and no layer/check contexts',()=>{
 const q=fixture(true),side=q.enemy(2500,4500);q.g.basicAttack(q.g.player,q.main);frame(q.g,200);q.g.houYiS1Casts=[];const nextId=q.g.houYiPassives.get(q.g.player).state.nextBrowserEffectId;for(let i=0;i<25;i++)frame(q.g,33);
 assert.equal(extras(q).length,3);assert.equal(side.hp,9769);assert.ok(extras(q).every(p=>p.nativeHouYiImpactRequests.length===1&&p.nativeHouYiImpactRequests[0].combineId===169050&&p.damage===77));assert.equal(q.g.houYiPassives.get(q.g.player).state.nextBrowserEffectId,nextId);assert.equal(q.g.player.attackStacks,3);
});
test('query skipped beyond400 emits no extras; actor2 birth snapshots query-entry pose, not basic-root entry',()=>{
 const q=fixture();q.enemy(2000,4000);q.g.basicAttack(q.g.player,q.main);frame(q.g,401);assert.equal(extras(q).length,0);
 const r=fixture();r.enemy(2000,4000);r.g.basicAttack(r.g.player,r.main);frame(r.g,199);r.g.player.pos.x+=5;const raw=r.g.movementRawPosition(r.g.player.pos);frame(r.g,1);assert.equal(r.g.houYiS1Casts[0].query.positionRaw.x,raw.x);assert.equal(r.g.houYiS1Casts[0].query.positionRaw.z,raw.z-250);
});
test('moving target keeps initial duration and updates destination CENTER/height without radius standoff',()=>{
 const q=fixture(),side=q.enemy(2000,4000);q.g.basicAttack(q.g.player,q.main);frame(q.g,200);const p=extras(q)[0],initial=p.nativeHouYiExtra.initialHorizontalDistance;q.g.houYiS1Casts=[];
 side.pos.x+=5;side.nativeElevation=2;const raw=q.g.movementRawPosition(side.pos),height=q.g.basicTargetInputs(side).bulletHeightRaw;frame(q.g,1000);
 assert.equal(p.nativeHouYiExtra.initialHorizontalDistance,initial);assert.deepEqual(p.nativeHouYiExtra.positionRaw,{x:raw.x,y:2000+height,z:raw.z});assert.equal(side.hp,9803);
});
test('pause freezes root/wrapper/child; target loss cancels while released children survive source death',()=>{
 const q=fixture(true),side=q.enemy(2500,4500);q.g.basicAttack(q.g.player,q.main);frame(q.g,200);q.g.paused=true;q.g.update(.04);assert.equal(extras(q)[0].nativeHouYiExtra.childMs,200);assert.equal(q.g.houYiExtraFanouts[0].childMs,200);q.g.paused=false;q.g.houYiS1Casts=[];q.g.player.dead=true;for(let i=0;i<25;i++)frame(q.g,33);assert.equal(side.hp,9769);
 const r=fixture(),other=r.enemy(2000,4000);r.g.basicAttack(r.g.player,r.main);frame(r.g,200);other.dead=true;frame(r.g,33);assert.equal(extras(r)[0].life,0);assert.equal(other.hp,10000);
});
