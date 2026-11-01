import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(readFileSync(new URL('../public/reference/native-combat/angela-s3-self-effect.json',import.meta.url)));
const graphBytes=readFileSync(new URL('../public/reference/native-combat/skill-damage-types.json',import.meta.url));
const graph=JSON.parse(graphBytes);
const fields=e=>Object.fromEntries(e.properties.map(q=>[q.name,q.value]));

test('Angela142310 retains exact source shield row and its separate self Action duration',()=>{
  assert.equal(p.dependencies[0].sha256,sha(graphBytes));
  const row=Buffer.from(p.combine.rowHex,'hex');assert.equal(sha(row),p.combine.rowSha256);
  assert.equal(row.length,1048);assert.equal(row.readUInt32LE(0),142310);assert.equal(row.readInt32LE(0xa0),3300);
  assert.equal(row.readInt16LE(0xb8),27);
  assert.deepEqual(Array.from({length:19},(_,i)=>row.readInt32LE(0xb8+8+i*4)),p.combine.parameters);
  assert.deepEqual(Array.from({length:19},(_,i)=>row.readInt32LE(0xb8+84+i*4)),p.combine.growth);
  assert.deepEqual(p.combine.parameters,[3,850,0,8800,...Array(15).fill(0)]);
  assert.deepEqual(p.combine.growth,[0,450,...Array(17).fill(0)]);
  assert.equal(p.combine.ageImmediateExecute,1);assert.equal(p.combine.maintainDepend,0);assert.equal(p.combine.clearRule,0);
  const root=graph.programs.find(q=>q.key==='f095c06a024f39f9');
  assert.deepEqual(p.rootTrigger,root.tracks.find(t=>t.index===5));
  assert.equal(p.rootTrigger.eventClass,'AGE::HitTriggerTick');assert.equal(p.rootTrigger.events[0].startMs,0);
  assert.deepEqual(fields(p.rootTrigger.events[0]),{targetId:0,SelfSkillCombineID_1:142310});
  assert.deepEqual(p.effectProgram,graph.programs.find(q=>q.key==='479aea64355e79eb'));
  assert.equal(p.effectProgram.declaredDurationMs,1000);
  for(const [index,kind]of [[0,'AGE::SkillFuncDuration'],[3,'AGE::SuperArmorDuration']]){
    const t=p.effectProgram.tracks[index];assert.equal(t.eventClass,kind);assert.equal(t.enabled,true);assert.equal(t.kind,0);assert.deepEqual(t.conditions,[]);
    assert.equal(t.events[0].startMs,0);assert.equal(t.events[0].durationMs,1000);
  }
});

test('original row-backed duration and Action setter fixtures preserve3300ms with actual SuperArmor scalability anchors',()=>{
  assert.equal(p.baseDurationFixture,3300);
  assert.deepEqual(p.durationFixture,{requested:3300,actionLength:3300,eventStart:0,eventDuration:3300});
  for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256,c.rva);
  assert.equal(sha(readFileSync(new URL('../tools/extraction/build_native_angela_s3_self_effect.py',import.meta.url))),p.generator.sha256);
  const byRva=Object.fromEntries(p.code.map(c=>[c.rva,c]));
  assert.equal(byRva['0x2ac8c3c'].bytesHex.slice(0,16),'20008052c0035fd6','source scalability returns1');
  assert.equal(p.bindings['0x474fe58'],'0x2ac8c44');assert.equal(p.bindings['0x4ab2b18'],'0x2ac8c3c');
  assert.equal(p.bindings['0x49bd658'],'0x3a0476c');assert.equal(p.bindings['0x4b6f2b0'],'0x3a046b4');
  assert.equal(p.bindings['0x49e7550'],'0x3a77074');assert.equal(p.bindings['0x4b7a2d0'],'0x3a77064');
  assert.equal(p.bindings['0x4a062f0'],'0x2dfa60c');
  assert.equal(p.bindings['0x4ad8af0'],'0x2df9e10');assert.equal(p.bindings['0x4ad8b00'],'0x2dfa2f8');
  assert.equal(p.registration.method.functionType,27);assert.equal(p.registration.method.callbackRva,'0x4134914');
  assert.equal(p.bindings['0x4be02f8'],'0x4131ed4');
});

test('root removal audit stays bounded and does not certify cancel cleanup, shield depletion or damage invulnerability',()=>{
  const root=graph.programs.find(q=>q.key==='f095c06a024f39f9');
  const actual=root.tracks.filter(t=>t.eventClass==='AGE::RemoveBuffTick').flatMap(t=>t.events.flatMap(e=>e.properties.filter(q=>q.name==='buffIds').map(q=>({track:t.index,kind:t.kind,conditions:t.conditions,flags:t.flags,buffIds:q.value}))));
  assert.deepEqual(p.rootRemoveBuffAudit,actual);assert.equal(actual.some(t=>t.buffIds.includes(142310)),false);
  assert.match(p.unknown.join(' '),/Final shield amount/);assert.match(p.unknown.join(' '),/Shield depletion/);
  assert.match(p.unknown.join(' '),/universal damage invulnerability/);assert.match(p.unknown.join(' '),/force-stop\/death\/interrupt/);
});
