import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const raw=await readFile('public/reference/native-combat/basic-input-route.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');
test('positive packet ingress pins actual dispatch/constructor cells without promoting ordinary UI range route',async()=>{
 assert.equal(sha(await readFile(p.dependency.path)),p.dependency.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.hex,'hex')),c.receipt.sha256);
 assert.ok(p.boundaries.some(s=>s.includes('ordinary UI')));assert.ok(p.boundaries.some(s=>s.includes('20percent')));
});
test('original writer/fastdecoder fixtures preserve opcode60 and all parameter bitpatterns',()=>{
 for(const f of p.packetFixtures){
  const b=Buffer.from(f.packetHex,'hex');assert.equal(b.readUInt32LE(0),60);
  assert.equal(b.readUInt32LE(4),f.inputArgsUnsigned[0]);assert.equal(b.readUInt32LE(8),f.inputArgsUnsigned[1]);
  assert.equal(b.readUInt8(16),f.inputArgsUnsigned[2]);assert.equal(b.readUInt32LE(12),f.inputArgsUnsigned[3]);
  assert.deepEqual(f.decodedArgsUnsigned,f.inputArgsUnsigned);assert.equal(f.readerAdvancedBytes,16);
 }
 assert.equal(p.fixtureContract.trailingPaddingBytesUnclaimed,true);
});
