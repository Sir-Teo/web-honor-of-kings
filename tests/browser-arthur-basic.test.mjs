import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const b=await build({stdin:{contents:"export{Game}from'./src/game';export{sourceToSimulation}from'./src/native-layout';export*from'./src/native-arthur-basic';export*from'./src/browser-arthur-basic';export{nativeArmorStage}from'./src/native-mitigation';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text+'\n//# sourceURL=virtual:arthur-basic-game\n').toString('base64'));
const proof=JSON.parse(readFileSync('public/reference/native-combat/arthur-basic.json'));
const rate={numerator:1n,denominator:1n};
const queryAdmission={ordinaryOriginalReceiverAndFixed1000:true,entryExitDispatchHandledSeparately:true,actualNormalUpdateInsideTrackWindow:true};
const amountAdmission={original166000SingleOverlay:true,ordinaryNoSplitOrOptionalTerms:true,actualSnapshotValuesAndHurtFlagAdmitted:true};
function fixture(kind='hero'){
  const g=new m.Game('arthur'),p=g.player;g.units=[p];p.pos={x:1000,y:800};p.nativeElevation=0;p.attack=333;
  g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
  const raw=g.movementRawPosition(p.pos),point=(x,z=0)=>m.sourceToSimulation({x:(raw.x+x)/1000,z:(raw.z+z)/1000});
  const t=g.createUnit(kind,'red',point(2500),{...(kind==='hero'?{heroId:'angela'}:{nativeUnitKey:'166000:1',nativeConfigId:166000}),hp:50000,maxHp:50000,armor:0});
  t.nativeElevation=0;return {g,p,t,point,raw};
}
const frame=(g,ms)=>g.updateProjectiles(ms/1000,ms);

test('original normal166000 calculator fixtures preserve AD and optional effective property36',()=>{
  for(const f of proof.amountFixtures)assert.equal(m.nativeArthurBasicAmountPrepared({physicalAttackSnapshot:f.physicalAttackSnapshot,attackIntensitySnapshot:f.payloadD4,attackIntensityEnabled:f.baseTermEnabled},amountAdmission),f.rawBaseline);
  assert.deepEqual(proof.primary.parameters,[0,0,10000,0,0,0,0,0,0,10000,0,0,0,0,0,0,0,0,0]);
  assert.equal(proof.primary.bAgeImmeExcute,0);assert.equal(proof.primary.skillFuncInstantStartMs,0);
  assert.throws(()=>m.nativeArthurBasicAmountPrepared({physicalAttackSnapshot:1,attackIntensitySnapshot:0,attackIntensityEnabled:true},{...amountAdmission,original166000SingleOverlay:false}));
});

test('source cadence is shared but ordinary action window remains200..500',()=>{
  const p=JSON.parse(readFileSync('public/reference/native-combat/arthur-s1-runtime.json'));
  for(const f of p.emulation.cadenceFixtures){
    let state=m.createNativeArthurBasicQueryClock();
    // Fixture entry points are receiver-relative clocks; preserve all source
    // worker decisions while shifting only the authored root-window origin.
    assert.equal(f.times.length,f.results.length);
    for(const [i,t] of f.times.entries()){
      const r=m.advanceNativeArthurBasicNormalQuery(state,200+t,true,queryAdmission);state=r.state;
      assert.equal(r.workerInvoked,f.results[i].workerInvoked);assert.equal(state.accumulatorMs,f.results[i].accumulatorAfter);assert.equal(state.previousRelativeMs,f.results[i].previousAfter);
    }
  }
  let state=m.createNativeArthurBasicQueryClock();let r=m.advanceNativeArthurBasicNormalQuery(state,201,true,queryAdmission);assert.equal(r.workerInvoked,true);state=r.state;
  for(const t of [201,250,499,500]){r=m.advanceNativeArthurBasicNormalQuery(state,t,true,queryAdmission);assert.equal(r.workerInvoked,false);state=r.state;}
  assert.throws(()=>m.advanceNativeArthurBasicNormalQuery(state,501,true,queryAdmission));
});

test('fresh200 equality waits; first201 births and queries; crossing500 has no final normal query',()=>{
  const a=m.createBrowserArthurBasicAction(16600,1,rate);
  assert.deepEqual(m.advanceBrowserArthurBasicAction(a,200),{birthRequested:false,queryWorkerInvoked:false});
  assert.deepEqual(m.advanceBrowserArthurBasicAction(a,0),{birthRequested:false,queryWorkerInvoked:false});
  assert.deepEqual(m.advanceBrowserArthurBasicAction(a,1),{birthRequested:true,queryWorkerInvoked:true});
  assert.equal(m.advanceBrowserArthurBasicAction(a,299).queryWorkerInvoked,false);assert.equal(a.rootMs,500);assert.equal(a.queryLeft,false);
  assert.equal(m.advanceBrowserArthurBasicAction(a,1).queryWorkerInvoked,false);assert.equal(a.queryLeft,true);
  m.advanceBrowserArthurBasicAction(a,999);assert.equal(a.ended,false);m.advanceBrowserArthurBasicAction(a,1);assert.equal(a.ended,true);
});

test('whole-window skip retains native enter/leave evidence and is explicitly outside browser normal-update admission',()=>{
  const f=proof.freshHitWindowFixtures.find(f=>f.currentMs===501);assert.deepEqual(f.events,[['enter',501],['leave',501]]);
  const a=m.createBrowserArthurBasicAction(16600,1,rate);assert.equal(m.advanceBrowserArthurBasicAction(a,501).queryWorkerInvoked,false);assert.equal(a.unsupported,'fresh whole hit window skipped');
});

test('Game known hero victim waits for hit201 then a separate positive hurt snapshot',()=>{
  const {g,p,t}=fixture();g.basicAttack(p,t);assert.equal(t.hp,50000);assert.equal(g.arthurBasicCasts[0].action.skillId,16600);
  frame(g,200);assert.equal(t.hp,50000);assert.equal(g.renderState().arthurBasic.pendingHurts,0);frame(g,1);assert.equal(t.hp,50000);assert.equal(g.arthurBasicHurts.inspect()[0].actionMs,0);
  frame(g,0);assert.equal(t.hp,50000);frame(g,1);assert.equal(t.hp,49667);assert.equal(g.isStunned(t),false);assert.equal(g.renderState().arthurBasic.appliedPrimaryHurts,1);
  frame(g,299);assert.equal(t.hp,49667);assert.equal(g.renderState().arthurBasic.queryWorkers,1);
});

test('ordinary A1 and A2 use separate recovered roots with the same physical victim path',()=>{
  const {g,p,t}=fixture();g.basicAttack(p,t);assert.equal(p.animationName,'Atk1');frame(g,201);frame(g,1);
  g.basicAttack(p,t);assert.equal(p.animationName,'Atk2');assert.equal(g.arthurBasicCasts.at(-1).action.skillId,16601);frame(g,201);frame(g,1);
  assert.equal(t.hp,49334);assert.equal(g.renderState().arthurBasic.acceptedVictims,2);
});

test('prepared attack-speed root clock stays independent of the primary hurt unit clock',()=>{
  const {g,p,t}=fixture();g.basicAttack(p,t);g.arthurBasicCasts[0].action.rate={numerator:2n,denominator:1n};
  frame(g,100);assert.equal(g.arthurBasicCasts[0].action.rootMs,200);assert.equal(g.renderState().arthurBasic.pendingHurts,0);frame(g,1);assert.equal(g.arthurBasicCasts[0].action.rootMs,202);assert.equal(g.arthurBasicHurts.inspect()[0].actionMs,0);
  frame(g,1);assert.equal(t.hp,49667);
});

test('source actor2 birth uses current source pose at201 and stays frozen under the explicit browser policy',()=>{
  const {g,p,t,point,raw}=fixture();g.basicAttack(p,t);frame(g,200);p.pos=point(500);frame(g,1);
  const box=structuredClone(g.arthurBasicCasts[0].action.box);assert.deepEqual(box.centerRaw,{x:raw.x+2000,y:0,z:raw.z});
  p.pos=point(1500,1000);p.heading=2;frame(g,33);assert.deepEqual(g.arthurBasicCasts[0].action.box,box);
});

test('a victim leaving the source box before first query whiffs; returning inside does not fabricate a second query',()=>{
  const {g,p,t,point}=fixture();g.basicAttack(p,t);frame(g,200);t.pos=point(6000);frame(g,1);assert.equal(g.renderState().arthurBasic.pendingHurts,0);
  t.pos=point(2500);frame(g,100);frame(g,200);assert.equal(t.hp,50000);assert.equal(g.renderState().arthurBasic.queryWorkers,1);assert.equal(g.renderState().arthurBasic.acceptedVictims,0);
});

test('prepared XYZ box rejects a vertically separated configured victim',()=>{
  const {g,p,t}=fixture();t.nativeElevation=8;g.basicAttack(p,t);frame(g,201);frame(g,1);assert.equal(t.hp,50000);assert.equal(g.renderState().arthurBasic.acceptedVictims,0);
});

test('Game query policy retains only selected victim and does not silently claim native bystander enumeration',()=>{
  const {g,p,t,point}=fixture();const other=g.createUnit('hero','red',point(2000),{heroId:'hou-yi',hp:50000,maxHp:50000,armor:0});
  g.basicAttack(p,t);t.dead=true;frame(g,201);frame(g,1);assert.equal(other.hp,50000);assert.equal(g.renderState().arthurBasic.acceptedVictims,0);
});

test('AD is sampled at query and physical defense at deferred hurt tick',()=>{
  const {g,p,t}=fixture();g.basicAttack(p,t);p.attack=400;frame(g,201);assert.equal(g.arthurBasicHurts.inspect()[0].amount,400);p.attack=999;t.armor=600;
  frame(g,1);assert.equal(t.hp,50000-m.nativeArmorStage({amount:400,defense:600,targetLevel:t.level,flatPenetration:0,percentPenetrationBasisPoints:0,damageType:0}).damage);
});

test('ordinary lane recipient gets source conditional control through500 inclusive; heroes do not',()=>{
  const {g,p,t}=fixture('minion');g.basicAttack(p,t);frame(g,201);frame(g,1);assert.equal(t.hp,49667);assert.equal(g.isStunned(t),true);
  const before={...t.pos};g.updateBot(t,.1,100);assert.deepEqual(t.pos,before);frame(g,499);assert.equal(g.isStunned(t),true);frame(g,1);assert.equal(g.isStunned(t),false);
});

test('ordinary action movement restriction begins after0 and includes500, independent of the charge effect',()=>{
  const {g,p,t}=fixture();const speed=g.moveSpeed(p);g.basicAttack(p,t);assert.equal(g.moveSpeed(p),speed);frame(g,1);assert.equal(g.moveSpeed(p),0);
  frame(g,499);assert.equal(g.moveSpeed(p),0);frame(g,1);assert.equal(g.moveSpeed(p),speed);
});

test('pause freezes roots; source death cancels unqueried attack while a created hurt survives by explicit browser policy',()=>{
  const {g,p,t}=fixture();g.basicAttack(p,t);g.paused=true;g.update(.04);assert.equal(g.arthurBasicCasts[0].action.rootMs,0);g.paused=false;p.dead=true;frame(g,201);assert.equal(t.hp,50000);assert.equal(g.arthurBasicCasts.length,0);
  const r=fixture();r.g.basicAttack(r.p,r.t);frame(r.g,201);r.p.dead=true;frame(r.g,1);assert.equal(r.t.hp,49667);
});

test('all20 placed tower/crystal victims enter the configured sphere path rather than immediate generic damage',()=>{
  const g=new m.Game('arthur'),p=g.player,targets=g.units.filter(u=>u.kind==='tower'||u.kind==='base');assert.equal(targets.length,20);
  p.pos={x:1000,y:800};p.nativeElevation=0;p.attack=333;const origin=g.movementRawPosition(p.pos);
  for(const target of targets){
    g.units=[p,target];g.arthurBasicCasts=[];g.arthurBasicHurts.reset();p.team=target.team==='blue'?'red':'blue';
    target.pos=m.sourceToSimulation({x:(origin.x+2500)/1000,z:origin.z/1000});target.nativeElevation=0;
    const before=target.hp,accepted=g.renderState().arthurBasic.acceptedVictims;
    assert.equal(g.arthurBasicSphereConfig(target).typeRaw,2);g.basicAttack(p,target);assert.equal(target.hp,before);assert.equal(g.arthurBasicCasts.length,1);
    frame(g,201);assert.equal(target.hp,before);assert.equal(g.renderState().arthurBasic.acceptedVictims,accepted+1);frame(g,1);assert.ok(target.hp<before);
  }
});

test('all12 source structure sphere choices retain exact ActorInfo fields and immutable dependencies',()=>{
  assert.equal(proof.structureConfiguredShapes.length,12);
  const sha=b=>createHash('sha256').update(b).digest('hex');
  for(const d of proof.dependencies)assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
  for(const c of proof.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
  for(const s of proof.structureConfiguredShapes)assert.equal(sha(readFileSync('public'+s.actorInfo.url)),s.actorInfo.sha256);
  assert.equal(sha(readFileSync('public/reference/native-combat/arthur-basic.json')),m.NATIVE_ARTHUR_BASIC.sha256);
});
