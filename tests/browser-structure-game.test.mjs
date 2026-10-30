import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export{nativeArmorStage}from'./src/native-mitigation';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const{Game,sourceToSimulation,nativeArmorStage}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:structure-game\n').toString('base64'));
function fixture(cfg=1690,distance=6000){
 const g=new Game('arthur'),s=g.units.find(u=>u.nativeConfigId===cfg);assert.ok(s);g.units=[s,g.player];s.pos={x:1000,y:800};s.nativeElevation=0;s.attack=333;
 const raw=g.movementRawPosition(s.pos),point=(dx,dz=0)=>sourceToSimulation({x:(raw.x+dx)/1000,z:(raw.z+dz)/1000});
 const p=g.player;p.team=s.team==='blue'?'red':'blue';p.pos=point(distance);p.hp=50000;p.maxHp=50000;p.armor=0;p.magicArmor=0;p.nativeElevation=0;
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};const emitted=[],fire=g.fireProjectile.bind(g);g.fireProjectile=(...args)=>{fire(...args);emitted.push(g.projectiles.at(-1));};return{g,s,p,point,emitted};
}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);
function child(q){q.g.basicAttack(q.s,q.p);frame(q.g,1);frame(q.g,1);return q.emitted[0];}
function untilImpact(q,p){for(let i=0;i<90&&!p.nativeStructureImpactRequests;i++)frame(q.g,33);assert.ok(p.nativeStructureImpactRequests);}
test('structure root Tick0 waits at0; child birth waits a separate later positive snapshot; tower300 equality waits',()=>{
 const q=fixture();q.g.basicAttack(q.s,q.p);assert.equal(q.g.structureCasts.length,1);assert.equal(q.g.projectiles.length,0);frame(q.g,0);assert.equal(q.g.projectiles.length,0);
 frame(q.g,1);const p=q.emitted[0];assert.equal(p.nativeStructure,undefined);assert.equal(p.nativeStructurePending.skillId,50006);frame(q.g,0);assert.equal(p.nativeStructure,undefined);
 frame(q.g,1);const birth={...p.nativeStructure.positionRaw};assert.equal(p.nativeStructure.childMs,1);assert.equal(p.nativeStructure.trackId,13);frame(q.g,299);assert.equal(p.nativeStructure.movement.entered,false);assert.deepEqual(p.nativeStructure.positionRaw,birth);
 frame(q.g,1);assert.equal(p.nativeStructure.movement.previousRelativeMs,1);assert.notDeepEqual(p.nativeStructure.positionRaw,birth);assert.equal(q.p.hp,50000);
});
test('crystal uses source birth and firstpositive12000-speed motion independently of tower delay',()=>{
 const q=fixture(92),p=child(q);assert.equal(p.nativeStructure.skillId,50005);assert.equal(p.nativeStructure.trackId,1);assert.equal(p.nativeStructure.childMs,1);assert.equal(p.nativeStructure.movement.entered,true);assert.equal(p.nativeStructure.movement.previousRelativeMs,1);assert.ok(p.nativeStructure.positionRaw.y<3000);assert.equal(q.g.structureCounters.get(q.s).state.timeout724,2200);
});
test('impact requests deferred actor2 stop, then primary waits nextmanager pass and strict >2 actionms',()=>{
 const q=fixture(92,2000),p=child(q);untilImpact(q,p);assert.equal(p.nativeStructure.objectStopRequested,true);assert.equal(p.nativeStructure.childEnded,false);assert.equal(p.nativeStructureHurtActionMs,0);assert.equal(p.nativeStructureHurtApplied,false);assert.equal(q.p.hp,50000);
 frame(q.g,0);frame(q.g,1);assert.equal(p.nativeStructureHurtActionMs,1);assert.equal(q.p.hp,50000);frame(q.g,1);assert.equal(p.nativeStructureHurtActionMs,2);assert.equal(q.p.hp,50000);frame(q.g,1);assert.equal(q.p.hp,49667);assert.equal(p.nativeStructureHurtApplied,true);assert.equal(q.g.renderState().structures.appliedPrimaryHurts,1);assert.equal(q.g.renderState().structures.queuedPrimaryHurts,1);assert.equal(p.nativeStructureSecondaryAdmission,'ordinary-excluded');
 assert.equal(p.nativeStructureImpactRequests[0].triggerQuery,'unresolved','known victim HP does not prove additional native query empty');
});
test('accepted damage snapshot remains distinct from CURRENT child-entry branch publication',()=>{
 const q=fixture();for(let i=0;i<6;i++)q.g.basicAttack(q.s,q.p);assert.deepEqual(q.g.structureCasts.map(c=>c.acceptedCountSnapshot),[1,2,3,4,5,6]);frame(q.g,1);frame(q.g,1);
 assert.ok(q.emitted.every(p=>p.nativeStructure.trackId===14),'publisher sees current654=6 on child entry');for(let i=0;i<45;i++)frame(q.g,33);
 assert.deepEqual(q.emitted.map(p=>p.nativeStructureImpactRequests[0].physicalCoefficient108),[10000,16000,22000,28000,34000,40000]);assert.deepEqual(q.emitted.map(p=>p.nativeStructureImpactRequests[0].rawNormalAmount),[333,532,732,932,1132,1332]);assert.equal(q.p.hp,45007);assert.ok(q.emitted.every(p=>p.nativeStructureHurtApplied));
});
test('crystal ramp uses separate source5000 increment and20000 cap',()=>{
 const q=fixture(92);for(let i=0;i<6;i++)q.g.basicAttack(q.s,q.p);frame(q.g,1);for(let i=0;i<50;i++)frame(q.g,33);
 assert.deepEqual(q.emitted.map(p=>p.nativeStructureImpactRequests[0].physicalCoefficient108),[10000,15000,20000,25000,30000,30000]);assert.equal(q.p.hp,45672);assert.ok(q.emitted.every(p=>p.nativeStructure.trackId===1));
});
test('source scene always-warm ignores timed gaps; hero/nonhero switches clear count without clearing720',()=>{
 const q=fixture();q.g.logicalElapsedMs=100;q.g.basicAttack(q.s,q.p);const c=q.g.structureCounters.get(q.s);assert.equal(c.contextD4,true);assert.equal(q.g.renderState().structures.counterContextPolicy,'source-kind1-pvp16-true');
 q.g.logicalElapsedMs=20000;q.g.basicAttack(q.s,q.p);assert.equal(q.g.structureCasts.at(-1).acceptedCountSnapshot,2,'same target does not use false-context timeout');
 const other=q.g.createUnit('hero',q.p.team,q.point(5000,1000),{heroId:'hou-yi'});q.g.logicalElapsedMs=21000;q.g.basicAttack(q.s,other);assert.equal(q.g.structureCasts.at(-1).acceptedCountSnapshot,1,'different valid target resets source true branch');
 q.g.logicalElapsedMs=22000;const m=q.g.createUnit('minion',q.p.team,q.point(3000),{nativeUnitKey:'166000:1',nativeConfigId:166000});q.g.basicAttack(q.s,m);assert.deepEqual(c.state,{count654:0,last720:21000,timeout724:1500});q.g.basicAttack(q.s,other);assert.equal(q.g.structureCasts.at(-1).acceptedCountSnapshot,1);
});
test('regular-update range reset is strict center-distance and retains720; remembered target participates',()=>{
 const q=fixture();q.g.logicalElapsedMs=100;q.g.basicAttack(q.s,q.p);const c=q.g.structureCounters.get(q.s);q.p.pos=q.point(8899);q.g.clearBrowserStructureTarget(q.s);assert.equal(c.rememberedTargetId,q.p.id);q.p.pos=q.point(8900);q.g.updateBrowserStructureCounter(q.s);assert.equal(c.state.count654,1);
 q.p.pos=q.point(8901);q.g.updateBrowserStructureCounter(q.s);assert.equal(c.state.count654,0);assert.equal(c.state.last720,100);assert.equal(c.rememberedTargetId,null);
});
test('true-context loss clears at exact range, while reacquiring the retained target preserves warming',()=>{
 const q=fixture();q.g.basicAttack(q.s,q.p);q.g.basicAttack(q.s,q.p);const c=q.g.structureCounters.get(q.s);q.g.clearBrowserStructureTarget(q.s);assert.equal(c.state.count654,2);assert.equal(c.rememberedTargetId,q.p.id);q.g.basicAttack(q.s,q.p);assert.equal(q.g.structureCasts.at(-1).acceptedCountSnapshot,3);
 q.p.pos=q.point(8900);q.g.clearBrowserStructureTarget(q.s);assert.equal(c.state.count654,0);assert.equal(c.rememberedTargetId,null);
});
test('stable execution victim remains known while additional source query is explicitly unresolved',()=>{
 const q=fixture(),bystander=q.g.createUnit('hero',q.p.team,q.point(3000),{heroId:'hou-yi',hp:50000,maxHp:50000,armor:0});const p=child(q);for(let i=0;i<60;i++)frame(q.g,33);
 assert.equal(q.p.hp,49667);assert.equal(bystander.hp,50000);assert.equal(p.nativeStructureImpactRequests[0].executionVictimId,q.p.id);assert.equal(p.nativeStructureImpactRequests[0].triggerQuery,'unresolved');
});
test('release snapshots attack, accepted count survives later controller changes, defense is sampled at hurt tick',()=>{
 const q=fixture(92,2000);q.g.basicAttack(q.s,q.p);q.s.attack=400;frame(q.g,1);const p=q.emitted[0];q.s.attack=999;frame(q.g,1);untilImpact(q,p);assert.equal(p.damage,400);assert.equal(p.nativeStructureImpactRequests[0].rawNormalAmount,400);
 q.g.structureCounters.get(q.s).state.count654=50;q.p.armor=600;frame(q.g,3);const amount=nativeArmorStage({amount:400,defense:600,targetLevel:q.p.level,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:0}).damage;assert.equal(q.p.hp,50000-amount);
});
test('pause freezes root and hurt clocks; source death cancels prerelease while released children persist',()=>{
 const q=fixture();q.g.basicAttack(q.s,q.p);q.g.paused=true;q.g.update(.04);assert.equal(q.g.structureCasts[0].rootMs,0);q.g.paused=false;q.s.dead=true;frame(q.g,1);assert.equal(q.emitted.length,0);
 const r=fixture(92,2000),p=child(r);r.s.dead=true;untilImpact(r,p);r.g.paused=true;r.g.update(.04);assert.equal(p.nativeStructureHurtActionMs,0);r.g.paused=false;frame(r.g,3);assert.equal(r.p.hp,49667);
 const t=fixture(92,2000),shot=child(t);untilImpact(t,shot);t.p.dead=true;frame(t.g,3);assert.equal(shot.nativeStructureHurtApplied,false);assert.equal(t.p.hp,50000);
});
test('ordinary configured lane minion receives primary only, with explicit secondary exclusion',()=>{
 const q=fixture(92);q.g.units=[q.s];const m=q.g.createUnit('minion',q.p.team,q.point(2000),{nativeUnitKey:'166000:1',hp:50000,maxHp:50000,armor:0});q.g.basicAttack(q.s,m);frame(q.g,1);for(let i=0;i<40;i++)frame(q.g,33);
 assert.equal(m.hp,49667);assert.equal(q.emitted[0].nativeStructureSecondaryAdmission,'ordinary-excluded');assert.equal(q.emitted[0].nativeStructureAcceptedCount,undefined);
});
