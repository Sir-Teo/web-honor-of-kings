import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(read('public/reference/native-equipment/sparkforged-bounce-damage.json'));

test('Sparkforged bounce child retains magical selector10 and independently authenticated growth parameters', () => {
  for (const dependency of proof.dependencies) assert.equal(sha(read(dependency.path)), dependency.sha256);
  const row = Buffer.from(proof.source.rowBytesHex, 'hex');
  assert.equal(sha(row), proof.source.rowSha256);
  assert.equal(row.readInt32LE(0), 911352);
  assert.equal(row.readInt16LE(0xb8), 1);
  assert.equal(row[0x39b], 0);
  assert.deepEqual([row.readInt32LE(0xc0), row.readInt32LE(0xc4), row.readInt32LE(0x110)], [10, 1600000, 171429]);
  assert.equal(proof.growthFixtures.length, 25);
  assert.equal(proof.amountFixtures.length, 25);
  const byLevel = proof.growthFixtures.slice(0, 16);
  assert.deepEqual(byLevel.map(f => f.selector10Baseline), [160, 177, 194, 211, 228, 245, 262, 280, 297, 314, 331, 348, 365, 382, 400, 400]);
  for (const [index, growth] of proof.growthFixtures.entries()) {
    const amount = proof.amountFixtures[index];
    assert.equal(growth.growthType, 0);
    assert.equal(growth.resolvedParam1, (1600000 + Math.imul(growth.selectedGrowthLevel - 1, 171429)) | 0);
    assert.equal(amount.flat, growth.resolvedParam1);
    assert.equal(amount.selector, 10);
    assert.equal(amount.amount, Math.trunc(amount.flat / 10000));
  }
  assert.deepEqual(proof.growthFixtures.filter(f => f.originatingSlot === 0).map(f => f.selectedGrowthLevel), [8, 8, 8]);
  assert.deepEqual(proof.growthFixtures.filter(f => f.originatingSlot === 2).map(f => f.selectedGrowthLevel), [6, 6, 6]);
  assert.deepEqual(proof.growthFixtures.filter(f => f.originatingSlot === 16).map(f => f.selectedGrowthLevel), [1, 8, 15]);
});

test('Sparkforged bounce and flat children have identical original auxiliary bodies after their IDs', () => {
  assert.equal(proof.auxiliary.identicalBytesExcludingId, true);
  const [bounce, flat] = proof.auxiliary.rows.map(entry => {
    const raw = Buffer.from(entry.bytesHex, 'hex');
    assert.equal(raw.length, 84);
    assert.equal(sha(raw), entry.sha256);
    assert.equal(raw.readInt32LE(0), entry.combineId);
    return raw;
  });
  assert.ok(bounce.subarray(4).equals(flat.subarray(4)));
  assert.deepEqual([bounce.readInt32LE(4), bounce.readInt32LE(8), bounce[0x16], bounce.readInt32LE(0x28)], [5000, 5000, 0, -1]);
  const packet = JSON.parse(read('public/reference/native-equipment/sparkforged-packets.json'));
  assert.equal(flat.toString('hex'), packet.auxiliary.bytesHex);
});

test('Sparkforged selected origin-copy windows preserve equipment1135 independently of mark category16', () => {
  assert.equal(proof.fixtureContract.targetCalls, 0);
  for (const f of proof.originCopyFixtures) {
    assert.equal(f.markUseCategory54, 16);
    for (const field of ['clonedMarkExecution224', 'markUseC8', 'markExecution224', 'hitTriggerChildExecution224']) assert.equal(f[field], f.inputOrigin);
  }
  assert.deepEqual(proof.originCopyFixtures.map(f => f.inputOrigin), [1135, 0, 16]);
  for (const code of proof.code) {
    const raw = Buffer.from(code.bytesHex, 'hex');
    assert.equal(raw.length, code.length);
    assert.equal(sha(raw), code.sha256);
  }
  assert.match(proof.limits.join(' '), /Scalar copies alone do not prove/);
  assert.match(proof.limits.join(' '), /No true-damage911353 route/);
});
