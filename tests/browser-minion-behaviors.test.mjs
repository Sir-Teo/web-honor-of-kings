import test from'node:test';
import assert from'node:assert/strict';
import{readFile}from'node:fs/promises';
import{createHash}from'node:crypto';
const p=JSON.parse(await readFile('public/reference/native-minion-behavior/profile.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const flatten=n=>[n,...n.children.flatMap(flatten)];

test('all31 lane ActorInfo joins retain exact source hashes, complete XML programs and normal/siege assignment',async()=>{
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 const stats=JSON.parse(await readFile('public/reference/native-entities/minion-stat-profile.json','utf8'));
 assert.equal(Object.keys(p.actors).length,31);assert.equal(Object.values(p.actors).filter(a=>a.kind==='normal').length,23);
 assert.equal(Object.values(p.actors).filter(a=>a.kind==='siege').length,8);
 assert.equal(Object.keys(p.programs).length,2);
 for(const [key,a]of Object.entries(p.actors)){
  assert.ok(p.programs[a.programKey]);const info=await readFile('public'+a.actorInfoUrl);assert.equal(sha(info),a.actorInfoSha256);
  const logical=p.programs[a.programKey].logicalPath.replace('/RawAssets/Shared/BtExported/','').replace(/\.xml$/,'');
  assert.ok(info.toString().includes('<BtResourcePath>'+logical+'</BtResourcePath>'));
  const row=Buffer.from(a.sourceRowBytesHex,'hex');assert.equal(row.length,624);assert.equal(sha(row),a.sourceRowSha256);
  assert.equal(row.readInt32LE(0),a.cfgId);assert.equal(row.readInt32LE(4),a.difficulty);
  assert.equal(row.readInt32LE(28),a.rawSightRadius);assert.equal(a.rawSightRadius,stats.units[key].raw.iSightR);
 }
 for(const r of Object.values(p.programs)){
  const raw=await readFile('public'+r.url);assert.equal(sha(raw),r.sourceSha256);assert.equal(raw.length,r.sourceBytes);
  const nodes=flatten(r.tree).filter(n=>n.tag==='node');assert.equal(nodes.length,r.nodeCount);
  assert.equal(new Set(nodes.map(n=>n.attributes.id)).size,r.nodeCount);
  assert.deepEqual([...raw.toString().matchAll(/<node class="([^"]+)" id="([^"]+)"/g)].map(m=>[m[1],m[2]]),nodes.map(n=>[n.attributes.class,n.attributes.id]));
 }
 assert.deepEqual(Object.values(p.programs).map(r=>r.nodeCount),[160,125]);
});
test('authored attack branches preserve acquisition, movement, completion and route ordering without promoting native consumers',()=>{
 for(const r of Object.values(p.programs)){
  const nodes=flatten(r.tree).filter(n=>n.tag==='node'),byId=new Map(nodes.map(n=>[n.attributes.id,n]));
  const props=n=>Object.assign({},...n.children.filter(c=>c.tag==='property').map(c=>c.attributes));
  assert.equal(props(byId.get('106')).Opr,'Self.behaviac::ObjAgent::GetSightArea()');
  const methods=nodes.filter(n=>props(n).Method).map(n=>props(n).Method),find=s=>methods.findIndex(m=>m.includes(s));
  assert.ok(find('SelectTarget(')<find('MoveToSkillTargetWithRange('));assert.ok(find('MoveToSkillTargetWithRange(')<find('RealUseSkill('));
  assert.ok(r.methodExpressions.some(m=>m.expression==='Self.behaviac::ObjAgent::IsUseSkillCompleted()'));
  assert.ok(find('ClearTarget(')<find('RealMovePosition('));
  assert.ok(r.methodExpressions.some(m=>m.expression.includes('GetDistanceByRouteWay()')));
 }
 const normal=Object.values(p.programs).find(r=>r.logicalPath.includes('Normal'));
 const siege=Object.values(p.programs).find(r=>r.logicalPath.includes('Siege'));
 assert.ok(normal.methodExpressions.some(m=>m.expression.includes('GetNewTargetByPriorityAtkCurLine(')));
 assert.ok(siege.methodExpressions.some(m=>m.expression.endsWith(',TargetPriority_Organ)')));
 assert.ok(p.limits.some(l=>l.includes('full BT kernel scheduling remain unjoined')));
});
test('ten method names match captured length-appended CRC and exact source registration/thunk cells',async()=>{
 const table=await readFile('public/reference/native-jungle-combat/xml-method-crc-table.bin');
 assert.equal(Object.keys(p.methodBindings).length,10);
 for(const [name,b]of Object.entries(p.methodBindings)){
  const bytes=Buffer.from(name);let v=0xffffffff;
  for(const c of [...bytes,bytes.length&255])v=(table.readUInt32LE(((v^c)&255)*4)^(v>>>8))>>>0;
  assert.equal(b.hash,v,name);const raw=Buffer.from(b.registrationBytesHex,'hex');
  const lo=Buffer.alloc(4),hi=Buffer.alloc(4);lo.writeUInt32LE((0x52800001|((v&65535)<<5))>>>0);hi.writeUInt32LE((0x72a00001|((v>>>16)<<5))>>>0);
  assert.ok(raw.includes(lo),name+' low CRC constant');assert.ok(raw.includes(hi),name+' high CRC constant');
  for(const t of b.sourceThunk.steps){assert.equal(t.relocationType,1027);assert.equal(sha(Buffer.from(t.bytesHex,'hex')),t.sha256);}
  assert.equal(sha(Buffer.from(b.sourceThunk.leafBytesHex,'hex')),b.sourceThunk.leafSha256);
 }
 assert.equal(p.methodBindings.CanUpdateCurFrame.sourceThunk.leafRva,'0x2d13d7c');
 assert.equal(p.methodBindings.GetSightArea.sourceThunk.leafRva,'0x2cfe1ec');
});
test('48 whole original frame-gate fixtures retain unsigned subtraction, equality and sticky105 rather than a guessed elapsed timer',()=>{
 assert.equal(p.frameGateFixtures.length,48);
 for(const f of p.frameGateFixtures){const admitted=((f.currentD8-f.previousE4)>>>0)>=f.period;
  assert.equal(f.result,admitted);assert.equal(f.flag105After,admitted?1:f.flag105Before);
 }
 assert.ok(p.frameGateFixtures.some(f=>f.currentD8<f.previousE4&&f.result));
 assert.ok(p.frameGateFixtures.some(f=>f.currentD8===3&&f.previousE4===0&&f.period===3&&f.result));
 assert.ok(p.frameGateFixtures.some(f=>!f.result&&f.flag105Before===1&&f.flag105After===1));
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(p.code.find(c=>c.label==='complete-CanUpdateCurFrame').bytesHex.length,80);
});
