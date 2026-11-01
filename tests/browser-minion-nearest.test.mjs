import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation}from'../scripts/simulation.mjs';
const m=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./native-minion-sight-runtime-profile';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{SimulationSession}from'../tools/interaction/simulation-session';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/nearest.json','utf8'));
const point=(x,z=0,y=0)=>({...m.sourceToSimulation({x:10+x/1000,z:-10+z/1000}),nativeElevation:y/1000});
function fixture(key='166001:1'){
 const g=new m.Game('arthur');g.units=[];const p=point(0),source=g.createUnit('minion','blue',p,{nativeUnitKey:key,attack:100,attackTimer:0,range:99999,ranged:true});source.id=31;
 const enemy=(x,z=0,options={})=>g.createUnit('hero','red',point(x,z),{heroId:'angela',hp:10000,maxHp:10000,armor:0,...options});
 return{g,source,enemy,query:(range=7000)=>g.nearestNormalMinionEnemy(source,range),bot:()=>g.updateBot(source,0,0,true)};
}
test('compact normal-lane sight keeps23 exact source assignments and excludes all eight siege keys',async()=>{
 const bytes=await readFile('public/reference/native-minion-behavior/profile.json'),p=JSON.parse(bytes),sha=b=>createHash('sha256').update(b).digest('hex');
 assert.equal(m.NATIVE_NORMAL_MINION_SIGHT_SOURCE.sha256,sha(bytes));const entries=Object.entries(p.actors).filter(([,a])=>a.kind==='normal');
 assert.equal(entries.length,23);assert.deepEqual(m.NATIVE_NORMAL_MINION_SIGHT_RANGES,Object.fromEntries(entries.map(([k,a])=>[k,a.rawSightRadius])));
 for(const [key,sight]of Object.entries(m.NATIVE_NORMAL_MINION_SIGHT_RANGES)){assert.ok([7000,8500].includes(sight));assert.ok([10010,10012,100121].includes(m.NATIVE_MINION_ATTACK_SLOTS[key]));}
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(proof.priorityEnum.value,2);assert.equal(Buffer.from(proof.priorityEnum.nameBytesHex,'hex').toString(),'TargetPriority_Organ\0');
 assert.equal(proof.priorityDispatch.initializedBytesObserved,false);assert.match(proof.priorityDispatch.xorInterpretationAuthority,/inference/);
});
test('whole original nearest fixtures match Game ranking for admitted normal-world candidates',()=>{
 assert.equal(proof.fixtures.length,116);let checked=0;
 for(const f of proof.fixtures){
  if(f.abandon||f.candidates.some(c=>c.actorType===4||c.soldierType===25))continue;
  const q=fixture();
  for(const c of f.candidates){
   if(c.attackable===false||c.receiver===false)continue; // Declared producer admission.
   const kind=c.monsterType===2?'monster':c.actorType===1?'minion':c.actorType===2?'tower':'hero';
   const u=q.g.createUnit(kind,c.camp===1?'blue':'red',point(c.dx??0,c.dz??0,c.y??0),{heroId:kind==='hero'?'angela':undefined,hp:10000,maxHp:10000});u.id=c.id;
  }
  assert.equal(q.query(f.radius)?.id??0,f.selected,JSON.stringify(f));checked++;
 }
 assert.ok(checked>=100);
});
test('all23 normal lane sight boundaries use raw XZ circles and ignore proxy radii',()=>{
 for(const [key,range]of Object.entries(m.NATIVE_NORMAL_MINION_SIGHT_RANGES))for(const axis of ['x','z'])for(const delta of [-1,0,1]){
  const f=fixture(key),u=f.enemy(axis==='x'?range+delta:0,axis==='z'?range+delta:0,{radius:99999});
  assert.equal(f.query(range),delta<0?u:undefined,JSON.stringify({key,axis,delta}));
 }
});
test('real normal-minion bot input chooses nearest native center across the anisotropic display bridge',()=>{
 const f=fixture(),x=f.enemy(6000),z=f.enemy(0,6500);assert.ok(Math.hypot(z.pos.x-f.source.pos.x,z.pos.y-f.source.pos.y)<Math.hypot(x.pos.x-f.source.pos.x,x.pos.y-f.source.pos.y));
 for(let i=0;i<3;i++)f.bot();assert.equal(f.g.renderState().minionAttacks.accepted,0);
 f.bot();assert.equal(f.g.renderState().minionAttacks.roots[0].targetId,x.id);
 const out=fixture();out.enemy(m.NATIVE_NORMAL_MINION_SIGHT_RANGES[out.source.nativeUnitKey]+1,0,{radius:99999});out.bot();assert.equal(out.g.renderState().minionAttacks.accepted,0);
});
test('stable tie order, nearer centers, live enemies and structure protection determine prepared candidates',()=>{
 const f=fixture(),a=f.enemy(5000,0,{radius:1}),b=f.enemy(-5000,0,{radius:99999});assert.equal(f.query(),a);
 f.g.units=[f.source,b,a];assert.equal(f.query(),b);const nearer=f.enemy(4000,0,{radius:0});assert.equal(f.query(),nearer);
 const g=fixture(),target=g.enemy(6000);g.enemy(1,0,{dead:true});g.g.createUnit('hero','blue',point(1),{heroId:'angela'});g.g.createUnit('monster','neutral',point(1));
 g.g.createUnit('tower','red',point(100),{lane:'mid',towerOrder:0});g.g.createUnit('tower','red',point(50000),{lane:'mid',towerOrder:1});
 assert.equal(g.query(),target);
});
test('siege units keep their separately qualified provisional selection until native category dispatch is joined',()=>{
 const keys=Object.keys(m.NATIVE_MINION_ATTACK_SLOTS).filter(k=>!Object.hasOwn(m.NATIVE_NORMAL_MINION_SIGHT_RANGES,k));assert.equal(keys.length,8);
 for(const key of keys){const f=fixture(key),x=f.enemy(2000),z=f.enemy(0,2200);f.bot();assert.equal(f.g.renderState().minionAttacks.roots[0].targetId,z.id);assert.notEqual(x.id,z.id);}
});
test('world replays reconstruct raw-sight decisions through the ordinary paired driver',()=>{
 const s=new m.SimulationSession({scenario:'world',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});s.advance(600);
 assert.ok(s.game.renderState().minionAttacks.accepted>0);assert.equal(m.SimulationSession.fromReplay(s.toReplay()).matched,true);
});
