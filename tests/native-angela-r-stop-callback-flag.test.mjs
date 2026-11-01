import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const sha = b => createHash('sha256').update(b).digest('hex');
const p = JSON.parse(read('public/reference/native-combat/angela-r-stop-callback-flag.json'));
test('U1 callback flag proof pins generator, source and native bytes', () => {
  assert.equal(sha(read(p.generator.path)), p.generator.sha256);
  for (const [path, hash] of Object.entries(p.dependencies)) assert.equal(sha(read(path)), hash);
  for (const c of [...p.code, p.parserAudit]) {
    const b = Buffer.from(c.bytesHex, 'hex');
    assert.equal(b.length, c.length);
    assert.equal(sha(b), c.sha256);
  }
  assert.equal(p.pointerJoins['0x49fe840'], '0x283c3b8');
  assert.equal(p.pointerJoins['0x4a96158'], '0x283c804');
  assert.deepEqual(p.parserAudit.template6cWrites, ['283d01c: strb w8, [x20, #0x6c]']);
});
test('all454 actual U1 property records select the original inline branch', () => {
  const asset = Buffer.from(p.source.bytesHex, 'hex');
  assert.equal(sha(asset), p.source.sha256);
  assert.equal(p.source.properties.length, 454);
  assert.equal(p.propertyFixtures.length, 454);
  for (const [i, q] of p.source.properties.entries()) {
    const raw = Buffer.from(q.rawHex, 'hex');
    assert.equal(asset[q.recordByteOffset], q.propertyIndex);
    assert.equal(asset.readUInt32LE(q.recordByteOffset + 1), raw.length);
    assert.deepEqual(asset.subarray(q.sourceByteOffset, q.sourceByteOffset + raw.length), raw);
    assert.equal(raw[0], 0);
    const f = p.propertyFixtures[i];
    assert.equal(f.sourceByteOffset, q.sourceByteOffset);
    assert.equal(f.branch, 'inline');
    assert.equal(f.read.bytesHex, '00');
    assert.equal(f.readerOffsetAfter, q.sourceByteOffset + 1);
    assert.equal(f.template6cAfter, 0);
  }
  assert.equal(p.counterfactualReference.branch, 'reference');
  assert.equal(p.counterfactualReference.override, 1);
});
test('fresh constructor and explicit reset clear optional callback6c', () => {
  assert.deepEqual(p.constructorFixtures.map(x => x.fill), [0, 170, 255]);
  for (const f of p.constructorFixtures) {
    assert.equal(f.fields68Through6cHex, '0000010000');
    assert.equal(f.callback6c, false);
  }
  assert.equal(p.resetFixture.initial6c, 1);
  assert.equal(p.resetFixture.after6c, 0);
  assert.match(p.contract.scope, /no blanket naturalstop/);
});
