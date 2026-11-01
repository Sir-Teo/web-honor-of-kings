import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
const p=JSON.parse(await readFile('public/reference/native-minion-behavior/targets.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const flatten=n=>[n,...n.children.flatMap(flatten)];
function consume(f){
 const ids=[0,0,0],distances=[f.radius**2,f.radius**2,f.radius**2],trace=[];
 for(const c of f.candidates){
  const kind=c.actorType??0,route=c.attackLine??0;
  const admitted=(c.camp??2)!==1&&c.attackable!==false&&c.receiver!==false&&
   !(kind===1&&c.monsterType===2)&&!(kind===4&&c.callActorVisible===false)&&
   !(kind===2&&f.controllerKind===1&&f.attackLine&&route&&f.attackLine!==route);
  const bucket=kind===1?0:kind===2?1:2,distance=(c.dx??0)**2+(c.dz??0)**2;
  if(admitted&&distance<distances[bucket]){distances[bucket]=distance;ids[bucket]=c.id;}
  trace.push({candidate:c.id,selected:[...ids]});
 }
 return{selected:ids.find(Boolean)??0,trace};
}
test('normal target consumers bind exact method chains, callback descriptor, source code and dependencies',async()=>{
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 const behavior=JSON.parse(await readFile('public/reference/native-minion-behavior/profile.json','utf8'));
 for(const [name,b]of Object.entries(p.methodBindings))assert.deepEqual(b,behavior.methodBindings[name]);
 assert.equal(p.methodBindings.IsTargetCanBeAttacked.sourceThunk.leafRva,'0x2d18b14');
 assert.equal(p.methodBindings.GetNewTargetByPriorityAtkCurLine.sourceThunk.leafRva,'0x2d0da68');
 assert.deepEqual(p.dispatch,{'0x4b3ae60':'0x36fbae8','0x49f21c0':'0x36f1a30','0x4b3ab60':'0x36f1450','0x4bb78b8':'0x3dd1484','0x4ab6f18':'0x2b16a94'});
 for(const c of p.code){const raw=Buffer.from(c.bytesHex,'hex');assert.equal(sha(raw),c.sha256);assert.equal(raw.length,c.length);}
 assert.equal(p.code.find(c=>c.rva==='0x36f1450').length,0x5e0);
 assert.match(p.contract.stubs.find(s=>s.startsWith('Ordered spatial')),/worker itself.*not executed/);
});
test('whole normal replacement query and callback retain independent category winners and strict XZ ranking',()=>{
 assert.equal(p.fixtures.length,326);let queries=0;
 for(const f of p.fixtures){
  if(!f.queryCalls.length)continue;
  queries++;assert.deepEqual(f.queryCalls,[{radius:f.radius,primary:1,secondary:2}]);
  const result=consume(f);assert.deepEqual(f.trace,result.trace,JSON.stringify(f));
  assert.equal(f.selected,result.selected||(f.current?.id??0),JSON.stringify(f));
 }
 assert.ok(queries>200);
 assert.ok(p.fixtures.some(f=>f.trace.some(t=>t.selected.every(Boolean))&&f.selected===f.trace.at(-1).selected[0]));
 for(const radius of [7000,8500])for(const kind of [0,1,2]){
  const at=p.fixtures.find(f=>!f.current&&f.radius===radius&&f.candidates.length===1&&f.candidates[0].actorType===kind&&f.candidates[0].dx===radius);
  const inside=p.fixtures.find(f=>!f.current&&f.radius===radius&&f.candidates.length===1&&f.candidates[0].actorType===kind&&f.candidates[0].dx===radius-1);
  assert.equal(at.selected,0);assert.equal(inside.selected,10);
 }
});
test('replacement keeps current lane targets and empty-query IDs without mistaking wrapper return for admission',()=>{
 let retained=0,replaced=0,invalid=0;
 for(const f of p.fixtures){
  if(f.method!=='replacement'||!f.current)continue;const c=f.current;
  if(c.present===false||c.valid===false||(c.actorType??0)===1){
   assert.equal(f.selected,c.id);assert.deepEqual(f.queryCalls,[]);assert.deepEqual(f.trace,[]);
   if(c.present===false||c.valid===false)invalid++;else retained++;
  }else{assert.equal(f.selected,consume(f).selected||c.id);replaced++;}
 }
 assert.equal(retained,10);assert.equal(invalid,6);assert.equal(replaced,30);
});
test('32 whole admission cases reject zero/missing/stale IDs or receiver/attackability failure and request clear',()=>{
 const cases=p.fixtures.filter(f=>f.method==='admission');assert.equal(cases.length,32);
 for(const f of cases){const c=f.current,admitted=!!c.id&&c.present&&c.valid&&c.receiver&&c.attackable;
  assert.equal(f.selected,Number(admitted));assert.deepEqual(f.clears,admitted?[]:['controller-clear']);assert.deepEqual(f.queryCalls,[]);
 }
 assert.equal(cases.filter(f=>f.selected).length,1);
});
test('authored replacement count remains tied to admitted BT visits with route abandonment still explicit',async()=>{
 const behavior=JSON.parse(await readFile('public/reference/native-minion-behavior/profile.json','utf8'));
 const normal=Object.values(behavior.programs).find(b=>b.logicalPath.includes('Normal'));
 const nodes=flatten(normal.tree).filter(n=>n.tag==='node'),byId=new Map(nodes.map(n=>[n.attributes.id,n]));
 const props=id=>Object.assign({},...byId.get(id).children.filter(n=>n.tag==='property').map(n=>n.attributes));
 assert.equal(props('102').Opl,'Self.behaviac::ObjAgent::CanUpdateCurFrame(3)');
 assert.equal(props('52').Operator,'Greater');assert.equal(props('52').Opr,'const ushort 5');
 assert.equal(props('61').Opr,'Self.behaviac::ObjAgent::GetNewTargetByPriorityAtkCurLine(uint Self.behaviac::ObjAgent::p_targetID,int Self.behaviac::ObjAgent::p_srchRange)');
 assert.equal(props('53').Opr,'const ushort 0');
 assert.equal(props('94').Opl,'Self.behaviac::ObjAgent::GetDistanceByRouteWay()');assert.equal(props('94').Opr,'const int 10000');
 assert.match(p.contract.authored,/not six rendered frames/);assert.ok(p.limits.some(s=>s.includes('No Game target-retention')));
});
