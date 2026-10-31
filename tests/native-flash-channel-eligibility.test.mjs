import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root=new URL('../',import.meta.url), read=p=>readFileSync(new URL(p,root));
const sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(read('public/reference/native-combat/flash-channel-eligibility.json'));
test('Flash channel proof retains code and generator receipts',()=>{
 assert.equal(sha(read(proof.generator.path)),proof.generator.sha256);
 for(const c of proof.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const d of proof.dependencies)assert.equal(sha(read(d.path)),d.sha256);
});
test('Original S3 ordinary forbid dispatch exempts native5 and9, then3',()=>{
 for(const f of proof.forbidFixtures){
  const calls=f.controllerCalls.filter(c=>c.virtual==='0x190');
  if(!f.validController){assert.equal(calls.length,0);continue;}
  const indices=calls.map(c=>c.index);
  assert.ok(indices.includes(6));assert.ok(!indices.includes(5));assert.ok(!indices.includes(9));
  assert.equal(indices.includes(3),f.track===10);
  assert.ok(calls.every(c=>c.force===0));
 }
 const early=proof.source.tracks[0].events[0].properties;
 assert.equal(early.find(p=>p.name==='forbidFilterSkill4').nativeFieldOffset,0xad);
});
test('Original prohibition readers retain counter, mask and special bypass distinctions',()=>{
 assert.equal(proof.readerFixtures.length,72);
 for(const f of proof.readerFixtures){
  const exempt=f.special&&f.extraCounter===0;
  const masked=f.reader==='0x36853d0'&&((f.ignoreMask>>f.index)&1)!==0;
  assert.equal(f.result,Number(!exempt&&!masked&&f.counter>0),JSON.stringify(f));
 }
 assert.ok(proof.limits.some(x=>x.includes('No conclusion')));
});
