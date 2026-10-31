import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('public/reference/native-combat/skill-change-timer-consumer.json'));
test('Managed replacement timer consumer preserves original code, metadata rows and dependency',()=>{
 for(const r of [p.generator,p.dependency,p.runtimeRegistry])assert.equal(sha(read(r.path)),r.sha256);
 for(const r of [...p.code,...p.metadata.methods])assert.equal(sha(Buffer.from(r.bytesHex,'hex')),r.sha256);
 for(const r of p.metadata.methods){assert.equal(sha(Buffer.from(r.typeRow.bytesHex,'hex')),r.typeRow.sha256);assert.equal(Buffer.from(r.bytesHex,'hex').readUInt32LE(4),r.typeRow.index);for(const s of r.strings){const raw=Buffer.from(s.bytesHex,'hex');assert.equal(sha(raw),s.sha256);assert.equal(raw.subarray(0,-1).toString(),s.text);}assert.deepEqual(r.strings.map(s=>s.text),[r.name,r.typeName]);}
 const method=(rva,name)=>assert.equal(p.metadata.methods.find(x=>x.rva===rva).name,name);
 method('0x5da6c08','OnSkillChangeLeftTimeChanged');method('0x6297630','OnSkillChangeLeftTimeChanged');method('0x6b969cc','SetLeftTime');
 assert.equal(p.relocations.find(r=>r.slot==='0xe9f5880').target,'0x6297630');
 assert.equal(p.relocations.find(r=>r.slot==='0xea23f88').target,'0x6b969cc');
 const capture=JSON.parse(read(p.runtimeRegistry.path)).capture.summary;
 for(const r of p.relocations){const actual=capture.gots.find(g=>g.slotRva===r.slot).target;assert.equal(actual.rva,r.target);assert.equal(actual.retainedSourceEqual,true);}
});
test('Original flat packet reader reorders native timer payload into typed handler arguments',()=>{
 assert.equal(p.packetFixtures.length,3);
 for(const f of p.packetFixtures){const b=Buffer.from(f.packetHex,'hex');
  assert.equal(b.readUInt32LE(0),1219);assert.equal(f.readerAdvancedBytes,16);assert.equal(f.flatFormat,1);
  assert.deepEqual(f.typedArguments,[b.readUInt32LE(4),b[16],b.readUInt32LE(8),b.readUInt32LE(12)]);
 }
});
test('Original typed consumer writes linker timer only after resolved actor and slot admission',()=>{
 assert.equal(p.consumerFixtures.length,10);
 for(const f of p.consumerFixtures){const i=f.input,accepted=i.actorManagerAvailable&&i.poolReferenceValid&&i.componentAvailable&&i.slotPresent&&i.slot<=15;
  assert.equal(f.reachedTimer,accepted);const b=Buffer.from(f.timerFieldsHex,'hex');
  const events=f.trace.filter(t=>t.kind==='event-dispatch-boundary');assert.equal(events.length,+accepted);
  if(accepted){assert.deepEqual([b.readUInt32LE(0),b.readUInt32LE(4)],[i.left,i.total]);assert.equal(events[0].eventID,54);
   const payload=Buffer.from(events[0].payloadHex,'hex');assert.deepEqual([payload.readUInt32LE(8),payload.readUInt32LE(12),payload.readUInt32LE(16)],[i.slot,i.left,i.total]);
  }else assert.deepEqual(b,Buffer.alloc(8,170));
 }
 assert.match(p.contract.join(' '),/potentially effectful endpoint/);assert.match(p.limits.join(' '),/compressed-mask format.*not covered/);
});
