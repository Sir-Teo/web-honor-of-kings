import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha = raw => createHash('sha256').update(raw).digest('hex');
const proof = JSON.parse(read('public/reference/native-equipment/sparkforged-chain-lifecycle.json'));
const authenticate = code => {
  const raw = Buffer.from(code.bytesHex, 'hex');
  if (code.length !== undefined) assert.equal(raw.length, code.length);
  assert.equal(sha(raw), code.sha256);
  return raw;
};

test('Sparkforged fresh ordinary insertion initializes one layer and reuses its original source-ID key', () => {
  for (const dependency of [...proof.dependencies, ...proof.oneShot.dependencies]) assert.equal(sha(read(dependency.path)), dependency.sha256);
  const insertion = proof.insertion, row = Buffer.from(insertion.sourceMark.bytesHex, 'hex');
  assert.equal(sha(row), insertion.sourceMark.rowSha256);
  assert.equal(row.readInt32LE(0), 911350);
  const cases = insertion.fixtures, ordinary = cases[0];
  assert.equal(insertion.fixtureContract.targetCalls, 0);
  assert.deepEqual(ordinary.steps.map(s => [s.layer, s.triggers, s.allocations]), [[1, 0, 1], [2, 0, 1], [1, 1, 1], [2, 1, 1], [1, 2, 1], [2, 2, 1]]);
  assert.deepEqual(ordinary.mapInsertions, ['0xde7f600000065']);
  assert.deepEqual(ordinary.lookups, Array(6).fill('0xde7f600000065'));
  assert.ok(ordinary.steps.every(s => s.maximum === 3000 && s.immediate));
  assert.equal(ordinary.notifications.length, 6);
  for (const control of cases.slice(3)) {
    assert.equal(control.steps[0].allocations, 0);
    assert.deepEqual(control.mapInsertions, []);
    assert.deepEqual(control.spawnRequests, []);
  }
  for (const code of insertion.code) authenticate(code);
});

test('Sparkforged mark expiry clears at 3000 while accepted additions refresh and reuse the mark', () => {
  const expired = proof.insertion.fixtures[1], refreshed = proof.insertion.fixtures[2];
  assert.deepEqual(expired.steps.map(s => [s.operation, s.layer, s.elapsed]), [
    ['insert', 1, 0], [2999, 1, 2999], [1, 0, 3000], ['insert', 1, 0], ['insert', 2, 0], ['insert', 1, 0],
  ]);
  assert.equal(expired.mapInsertions.length, 1);
  assert.deepEqual(refreshed.steps.map(s => [s.layer, s.elapsed]), [[1, 0], [1, 2999], [2, 0], [2, 2999], [0, 3000]]);
  assert.equal(refreshed.mapInsertions.length, 1);
});

test('Sparkforged one-shot listener selects basic0 and requests self removal after child request', () => {
  const once = proof.oneShot, row = Buffer.from(once.source.rowBytesHex, 'hex');
  assert.equal(sha(row), once.source.rowSha256);
  assert.equal(row.readInt32LE(0), 911355);
  assert.equal(row.readInt16LE(0xb8), 33);
  assert.deepEqual(Array.from({length: 19}, (_, i) => row.readInt32LE(0xc0 + i * 4)), [911351, 1, 0, 0, 0, -1, ...Array(13).fill(0)]);
  assert.equal(once.fixtures.length, 9);
  for (const fixture of once.fixtures) {
    if (fixture.input.hurt178 === 0) {
      assert.equal(fixture.requests[0].childCombineId, 911351);
      assert.equal(fixture.removalRequests[0].buff, '0x209000');
      assert.equal(fixture.removalRequests[0].force, 0);
      assert.equal(fixture.lastProcTime, 1234);
    } else {
      assert.deepEqual(fixture.requests, []);
      assert.deepEqual(fixture.removalRequests, []);
      assert.equal(fixture.lastProcTime, 0);
    }
  }
  assert.deepEqual(once.instantSetup, {
    selectedFunctionIndex: 0, selectedRecordOffset: 0xb8, phase110: 0, functionType60: 33, frequency64: 0,
    parameters: [911351, 1, 0, 0, 0, -1, ...Array(13).fill(0)],
  });
  assert.deepEqual(once.registrationFixtures.map(f => f.calls.length), [2, 0, 1]);
  for (const code of once.code) authenticate(code);
  assert.match(once.limits.join(' '), /completion and immediate repeat suppression are not proved/);
});

test('Sparkforged original consumer reloads live listener bounds and mark startup requests a full frame delta', () => {
  const [without, appended] = proof.oneShot.appendFixtures;
  assert.deepEqual(without.requests.map(r => r.childCombineId), [911356]);
  assert.deepEqual(appended.requests.map(r => r.childCombineId), [911356, 911351]);
  assert.deepEqual(without.removalRequests, []);
  assert.equal(appended.removalRequests[0].buff, '0x21e000');
  const start = proof.markActionStartup;
  assert.equal(start.targetCalls, 0);
  assert.deepEqual(start.fixtures.map(f => f.initialUpdates.map(r => r.delta)), [[0], [66], [66], [], []]);
  for (const code of start.code) authenticate(code);
  assert.match(proof.limits.join(' '), /independent fixtures do not constitute a joint/);
});
