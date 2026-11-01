import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{compileSimulation}from'../scripts/simulation.mjs';
const m=await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./native-minion-line-runtime-profile';export{NATIVE_NORMAL_MINION_SIGHT_RANGES}from'./native-minion-sight-runtime-profile';export{NATIVE_MINION_ATTACK_SLOTS}from'./native-minion-attack-profile';export{NATIVE_WAVE_PROFILE}from'./native-wave-profile';export{SimulationSession}from'../tools/interaction/simulation-session';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/current-line.json','utf8'));
const cfgByRoute=[1693,1696,1697,1698,1699,16100,16101];
const point=(x,z=0)=>m.sourceToSimulation({x:10+x/1000,z:-10+z/1000});
function fixture(key='166001:1',route=4){
 const g=new m.Game('arthur');g.units=[];const source=g.createUnit('minion','blue',point(0),{nativeUnitKey:key,nativeAttackRouteId:route,ranged:true,range:240,attack:100,attackTimer:0});source.id=31;
 const tower=(x,attackRoute,options={})=>g.createUnit('tower','red',point(x),{...g.preparedStructureStats(cfgByRoute[attackRoute],0),nativeConfigId:cfgByRoute[attackRoute],armor:0,...options});
 return{g,source,tower,query:(radius=8500)=>g.nearestNormalMinionEnemy(source,radius),bot:()=>g.updateBot(source,0,0,true)};
}
test('registered iAktRouteID offset binds all20 selected placements and the compact12-row runtime map',async()=>{
 const bytes=await readFile('public/reference/native-minion-behavior/current-line.json'),sha=b=>createHash('sha256').update(b).digest('hex');
 assert.equal(sha(bytes),m.NATIVE_MINION_STRUCTURE_ATTACK_ROUTES_SOURCE.sha256);
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 const f=proof.field;assert.equal(f.name,'iAktRouteID');assert.equal(Buffer.from(f.metadataNameBytesHex,'hex').toString(),f.name);assert.equal(f.rawOffset,0x68);assert.equal(f.registeredOffset,0x70);
 const registered=Buffer.from(f.registeredBytesHex,'hex');assert.equal(sha(registered),f.registeredSha256);assert.equal(f.startReceipt.sha256,f.endReceipt.sha256);assert.equal(f.startReceipt.sha256,f.registeredSha256);
 assert.equal(registered.readInt32LE((f.metadataFieldIndex-f.metadataTypeFieldStart)*4),0x70);assert.equal(f.historicalWholeSourceTableEquality.fullByteEquality,true);
 let placements=0;const expected={};
 for(const [key,s]of Object.entries(proof.structures)){const raw=Buffer.from(s.rowBytesHex,'hex');assert.equal(sha(raw),s.rowSha256);assert.equal(raw.length,280);assert.equal(raw.readInt32LE(0x68),s.attackRouteId);expected[key]=s.attackRouteId;placements+=s.placementIds.length;}
 assert.equal(placements,20);assert.equal(Object.keys(expected).length,12);assert.deepEqual(m.NATIVE_MINION_STRUCTURE_ATTACK_ROUTES,expected);
 for(const [team,lanes]of Object.entries(proof.waveRoutes))for(const [lane,route]of Object.entries(lanes))assert.equal(m.NATIVE_WAVE_PROFILE[team][lane].routeId,route);
 for(const c of proof.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.deepEqual(proof.wrapperCalls,[{radius:8500,abandon:77,allowedJungleSubtype:25,currentLine:1,excludedOrganType:0,retainedTargetShortcut:0}]);
});
test('444 whole original primary-selector fixtures match Game over its represented candidate domain',()=>{
 assert.equal(proof.fixtures.length,444);let checked=0;
 for(const f of proof.fixtures){
  if(f.abandon||!f.currentLine||f.controllerKind!==1||f.excludedOrganType||f.candidates.some(c=>c.actorType===4||c.soldierType===25))continue;
  const q=fixture('166001:1',f.attackLine);
  for(const c of f.candidates){
   if(c.attackable===false||c.receiver===false)continue;
   const kind=c.monsterType===2?'monster':c.actorType===1?'minion':c.actorType===2?'tower':'hero';
   const t=q.g.createUnit(kind,c.camp===1?'blue':'red',point(c.dx??0,c.dz??0),{heroId:kind==='hero'?'angela':undefined,nativeConfigId:kind==='tower'?cfgByRoute[c.attackLine??0]:undefined,hp:10000,maxHp:10000});t.id=c.id;
  }
  assert.equal(q.query(f.radius)?.id??0,f.selected,JSON.stringify(f));checked++;
 }
 assert.equal(checked,426);
});
test('all23 normal keys exclude mismatched inner routes while unrestricted organs still compete by distance',()=>{
 for(const key of Object.keys(m.NATIVE_NORMAL_MINION_SIGHT_RANGES))for(let route=1;route<=6;route++){
  const f=fixture(key,route),wrong=f.tower(1000,route%6+1),own=f.tower(2000,route);assert.equal(f.query(),own);
  const unrestricted=f.tower(500,0);assert.equal(f.query(),unrestricted);unrestricted.dead=true;own.dead=true;assert.equal(f.query(),undefined);assert.equal(wrong.dead,false);
 }
});
test('real normal bot attacks the admitted inner tower and never damages the nearer mismatched route',()=>{
 const f=fixture(),wrong=f.tower(1000,5),own=f.tower(2000,4),wrongHealth=wrong.hp,ownHealth=own.hp;
 for(let i=0;i<3;i++)f.bot();assert.equal(f.g.renderState().minionAttacks.accepted,0);f.bot();assert.equal(f.g.renderState().minionAttacks.roots[0].targetId,own.id);
 const bot=f.g.updateBot.bind(f.g);f.g.updateBot=(u,dt,delta)=>{if(u===f.source)bot(u,dt,delta);};f.g.updatePlayer=f.g.updateStructure=f.g.advanceHeroRegeneration=f.g.advanceManaRegeneration=f.g.deliverArthurPassive=f.g.advanceArthurPassiveActions=()=>{};
 f.g.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};f.g.jungleCamps.advanceTo=()=>[];
 for(let i=0;i<40;i++){f.g.updateNativeLogic(66);f.g.updateNativeActors(66);}
 assert.ok(own.hp<ownHealth);assert.equal(wrong.hp,wrongHealth);assert.ok(f.g.renderState().minionAttacks.appliedHurts>0);
});
test('unknown/zero routes, unknown organ configs and non-organ candidates preserve their preceding admission',()=>{
 for(const route of [0,undefined]){const f=fixture();f.source.nativeAttackRouteId=route;const wrong=f.tower(1000,5);assert.equal(f.query(),wrong);}
 const f=fixture(),unknown=f.tower(1000,5,{nativeConfigId:999999});assert.equal(f.query(),unknown);unknown.dead=true;
 const hero=f.g.createUnit('hero','red',point(2000),{heroId:'angela',nativeConfigId:16100});assert.equal(f.query(),hero);
 for(const key of Object.keys(m.NATIVE_MINION_ATTACK_SLOTS).filter(k=>!Object.hasOwn(m.NATIVE_NORMAL_MINION_SIGHT_RANGES,k))){
  const f=fixture(key),wrong=f.tower(1000,5);f.tower(2000,4);f.bot();assert.equal(f.g.renderState().minionAttacks.roots[0].targetId,wrong.id);
 }
});
test('ordinary spawning carries all six authored routes into live units and deterministic world replay',()=>{
 const s=new m.SimulationSession({scenario:'world',hero:'arthur',seed:42,rank:1,spinTarget:'hero'});s.advance(200);
 const units=s.game.units.filter(u=>u.kind==='minion');assert.equal(new Set(units.map(u=>u.nativeAttackRouteId)).size,6);
 for(const u of units)assert.equal(u.nativeAttackRouteId,m.NATIVE_WAVE_PROFILE[u.team][u.lane].routeId);
 assert.equal(m.SimulationSession.fromReplay(s.toReplay()).matched,true);
});
