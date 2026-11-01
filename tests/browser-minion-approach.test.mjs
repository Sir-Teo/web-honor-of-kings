import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation,withSeed}from'../scripts/simulation.mjs';
const m=await compileSimulation("export{Game}from'./game';export{nativeAttackSearchReachRaw}from'./native-attack-search-reach';export{sourceToSimulation}from'./native-layout';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{NATIVE_WAVE_UNITS}from'./native-wave-profile';export{nativeMinionStats}from'./native-minion-stats';export{NATIVE_NORMAL_MINION_SIGHT_RANGES}from'./native-minion-sight-runtime-profile';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/approach.json','utf8'));
const point=raw=>m.sourceToSimulation({x:-20+raw/1000,z:-20});
function fixture(key='166001:1',hero='arthur'){
 const g=new m.Game(hero),t=g.player,structures=g.units.filter(u=>u.kind==='tower'||u.kind==='base');t.pos=point(1000);t.hp=t.maxHp=10000;t.armor=0;g.units=[t];
 const n=m.NATIVE_WAVE_UNITS[key],stats=m.nativeMinionStats(key,0);
 const s=g.createUnit('minion','red',point(0),{nativeUnitKey:key,nativeTemplate:n.templateId,nativeConfigId:n.cfgId,ranged:n.soldierTypeEnum!=='RES_SOLDIER_TYPE_MELEE',
  hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,speed:stats.speedRaw,range:n.soldierTypeEnum==='RES_SOLDIER_TYPE_MELEE'?55:240,attackTimer:0});
 g.updatePlayer=g.updateBot=g.updateStructure=g.advanceHeroRegeneration=g.advanceManaRegeneration=g.deliverArthurPassive=g.advanceArthurPassiveActions=()=>{};
 // Approach starts with an already prepared eligible candidate. Acquisition
 // and its independent sight boundary have their own nearest-selector suite.
 g.nearestNormalMinionEnemy=()=>t;
 g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};g.jungleCamps.advanceTo=()=>[];
 const bot=(delta=66)=>withSeed(1,()=>m.Game.prototype.updateBot.call(g,s,delta/1000,delta,true));
 const tick=n=>{for(let i=0;i<n;i++){g.updateNativeLogic(66);g.updateNativeActors(66);}};
 // Force prepared agent visits to isolate the leaf from global admission.
 // Separate update/paired lab tests cover the default outer and inner gates.
 if(Object.hasOwn(m.NATIVE_NORMAL_MINION_SIGHT_RANGES,key))for(let i=0;i<3;i++)bot(0);
 return{g,s,t,structures,bot,tick,view:()=>g.renderState().minionAttacks};
}
test('nine source rows bind range appointment, target-rule fields and complete native helpers without relabeling their offsets',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 assert.deepEqual(proof.fieldOffsets,{bRangeAppointType:216,bSkillTargetRule:289,bSkillUseRule:288,iMaxAttackDistance:244});
 const source=JSON.parse(await readFile('public/reference/native-combat/minion-attack-actions.json','utf8'));
 assert.equal(Object.keys(proof.skills).length,9);
 for(const p of Object.values(proof.skills)){
  const r=source.sourceRows.find(r=>r.tableKey==='d98d347e2b0c0ac5'&&r.id===p.skillId),raw=Buffer.from(r.bytesHex,'hex');
  assert.equal(p.rowSha256,sha(raw));assert.equal(raw[216],p.bRangeAppointType);assert.equal(p.bRangeAppointType,1);
  assert.equal(raw[289],p.bSkillTargetRule);assert.equal(raw[288],p.bSkillUseRule);assert.equal(raw.readInt32LE(244),p.configuredRangeRaw);
 }
 for(const c of proof.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.ok(proof.code.some(c=>c.rva==='0x2d10124'&&c.length===0x4a8));assert.ok(proof.code.some(c=>c.rva==='0x2f90864'&&c.length===0x194));
});
test('756 whole original actor-target setter/approach fixtures match reused common-frame arithmetic at all admitted boundaries',()=>{
 assert.equal(proof.fixtures.length,756);
 for(const f of proof.fixtures){const range=proof.skills[f.skillId].configuredRangeRaw;
  const reached=m.nativeAttackSearchReachRaw({originRaw:[10000,f.sourceYRaw,-10000],candidateRaw:[10000+f.dxRaw,0,-10000+f.dzRaw],effectiveSlotRangeRaw:range+f.targetExtentRaw,commonNativeFrame:true});
  assert.equal(!reached,f.needsApproach,JSON.stringify(f));assert.equal(f.contextKind,1);assert.equal(f.sourceRefCountAfter,10);assert.equal(f.targetRefCountAfter,11);
 }
 assert.ok(proof.fixtures.some(f=>f.dxRaw===0&&f.dzRaw===0&&!f.needsApproach));
 assert.ok(proof.fixtures.some(f=>f.sourceYRaw!==0&&!f.needsApproach));
});
test('all31 configured lane units stand and attack at range plus configured hero extent, independently of center search',()=>{
 for(const key of Object.keys(m.NATIVE_MINION_ATTACK_SLOTS))for(const hero of ['arthur','hou-yi']){
  const f=fixture(key,hero),range=f.g.basicSearchRangeRaw(f.s),extent=f.g.arthurBasicSphereConfig(f.t).browserRadiusRaw;
  f.t.pos=point(range+extent);assert.equal(f.g.basicSearchContains(f.s,f.t),false);const start={...f.s.pos};f.bot();
  assert.deepEqual(f.s.pos,start,key);assert.equal(f.view().accepted,1,key);assert.equal(f.view().roots[0].targetId,f.t.id);
  f.tick(40);assert.equal(f.view().appliedHurts,1,key);assert.equal(f.t.hp,10000-f.s.attack);
 }
});
test('one raw unit beyond approach reach moves first; the next in-range decision starts the real deferred root',()=>{
 for(const key of ['166000:1','166001:1','166002:1','1660025:1']){
  const f=fixture(key),reach=f.g.basicSearchRangeRaw(f.s)+f.g.arthurBasicSphereConfig(f.t).browserRadiusRaw;
  f.t.pos=point(reach+1);const start={...f.s.pos};f.bot();assert.ok(f.s.pos.x>start.x);assert.equal(f.view().accepted,0);
  const approached={...f.s.pos};f.bot();assert.deepEqual(f.s.pos,approached);assert.equal(f.view().accepted,1);assert.equal(f.t.hp,10000);
 }
});
test('close ranged minions keep their position through real attacks instead of performing the generic retreat',()=>{
 for(const key of ['166001:1','1660012:1','166002:1','1660025:1','1660026:1']){
  const f=fixture(key);f.t.pos=point(100);const start={...f.s.pos};f.bot();assert.deepEqual(f.s.pos,start);assert.equal(f.view().accepted,1);
  f.tick(40);f.bot();f.bot();assert.deepEqual(f.s.pos,start);assert.equal(f.view().accepted,2);assert.equal(f.view().appliedHurts,1);
 }
});
test('installed wizard skill changes update approach reach and actor-target basic admission',()=>{
 const f=fixture('1660012:1'),extent=f.g.arthurBasicSphereConfig(f.t).browserRadiusRaw;
 assert.equal(f.g.basicSearchRangeRaw(f.s),6000);f.bot();f.tick(20);assert.equal(f.g.basicSearchRangeRaw(f.s),7000);
 f.t.pos=point(7000+extent);const start={...f.s.pos};f.bot();f.bot();assert.deepEqual(f.s.pos,start);assert.equal(f.view().roots[0].skillId,10022);
 f.tick(100);f.bot();f.bot();assert.equal(f.view().roots[0].skillId,10012);
});
test('source-configured tower and crystal extents feed the same approach and delayed damage receiver',()=>{
 for(const kind of ['tower','base']){
  const f=fixture(),target=f.structures.find(u=>u.kind===kind&&u.team==='blue'),extent=f.g.arthurBasicSphereConfig(target).browserRadiusRaw;
  assert.equal(extent,kind==='tower'?450:2400);target.pos=point(f.g.basicSearchRangeRaw(f.s)+extent);
  f.t.pos=point(-30000);f.g.units=[f.t,f.s,target];assert.equal(f.g.structureProtected(target),false);const hp=target.hp,start={...f.s.pos};
  f.g.nearestNormalMinionEnemy=()=>target;
  f.bot();assert.deepEqual(f.s.pos,start);assert.equal(f.view().roots[0].targetId,target.id);f.tick(40);
  assert.equal(f.view().appliedHurts,1);assert.ok(target.hp<hp);
 }
});
test('unconfigured minions retain legacy strategy; unknown normal-target geometry uses the declared zero-extent input',()=>{
 const unknown=fixture();unknown.s.nativeUnitKey='unknown';unknown.t.pos=point(100);const before={...unknown.s.pos};unknown.bot();assert.notDeepEqual(unknown.s.pos,before);assert.equal(unknown.view().accepted,0);
 const target=fixture();target.t.heroId=undefined;target.t.pos=point(100);const start={...target.s.pos};assert.equal(target.g.arthurBasicSphereConfig(target.t),undefined);
 target.bot();assert.deepEqual(target.s.pos,start);assert.equal(target.view().accepted,1);
});
test('normal minion Running approach keeps its selected actor and follows its current position through attack handoff',()=>{
 const f=fixture('166000:1');f.t.pos=point(5000);f.bot();assert.equal(f.view().accepted,0);
 const decoy=f.g.createUnit('hero','blue',point(100),{heroId:'arthur',hp:10000,maxHp:10000});
 f.g.nearestNormalMinionEnemy=()=>decoy;
 const requests=[],move=f.g.moveUniform.bind(f.g);f.g.moveUniform=(u,p,ms)=>{requests.push({...p});move(u,p,ms);};
 f.t.pos=m.sourceToSimulation({x:-20,z:-15});f.bot();assert.equal(f.view().accepted,0);assert.deepEqual(requests,[f.t.pos]);
 f.t.pos={...f.s.pos};f.bot();assert.equal(f.view().accepted,1);assert.equal(f.view().roots[0].targetId,f.t.id);
 f.tick(40);decoy.pos={...f.s.pos};f.bot();assert.equal(f.view().accepted,1);f.bot();assert.equal(f.view().accepted,2);assert.equal(f.view().roots[0].targetId,f.t.id);
});
test('normal chase includes exact search boundary, clears beyond it and reacquires on a later decision',()=>{
 const f=fixture('166000:1');f.t.pos=point(5000);f.bot();
 const a=f.g.movementRawPosition(f.s.pos),at=dx=>m.sourceToSimulation({x:(a.x+dx)/1000,z:a.z/1000});
 f.t.pos=at(7000);const before={...f.s.pos};f.bot(0);assert.deepEqual(f.s.pos,before);assert.equal(f.g.normalMinionBots.get(f.s).brain.approachingTargetId,f.t.id);
 f.t.pos=at(7001);f.bot();assert.deepEqual(f.s.pos,before);assert.equal(f.g.normalMinionBots.get(f.s).brain.approachingTargetId,0);assert.equal(f.view().accepted,0);
 f.t.pos={...f.s.pos};f.bot();assert.equal(f.view().accepted,0);f.bot();assert.equal(f.view().accepted,1);
});
test('dead and removed chase actors stop the movement action before the next target query',()=>{
 for(const removal of ['dead','removed','protected']){
  const f=fixture('166000:1');f.t.pos=point(5000);f.bot();const before={...f.s.pos};let queries=0;
  f.g.nearestNormalMinionEnemy=()=>{queries++;return undefined;};
  if(removal==='dead')f.t.dead=true;
  else if(removal==='removed')f.g.units=f.g.units.filter(u=>u!==f.t);
  else f.g.structureProtected=u=>u===f.t;
  f.bot();assert.deepEqual(f.s.pos,before);assert.equal(queries,0);assert.equal(f.g.normalMinionBots.get(f.s).brain.approachingTargetId,0);
  f.bot();f.bot();f.bot();assert.equal(queries,1);
 }
});
test('a separately accepted attack replaces the pending chase instead of resuming stale movement afterward',()=>{
 const f=fixture('166000:1');f.t.pos=point(5000);f.bot();assert.equal(f.g.normalMinionBots.get(f.s).brain.approachingTargetId,f.t.id);
 f.t.pos={...f.s.pos};f.g.basicAttack(f.s,f.t);assert.equal(f.view().accepted,1);assert.equal(f.g.normalMinionBots.get(f.s),undefined);
 f.tick(40);assert.equal(f.view().appliedHurts,1);
});
