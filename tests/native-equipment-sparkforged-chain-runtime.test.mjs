import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(read('public/reference/native-equipment/sparkforged-chain-runtime.json'));
const authenticate = code => {
  const raw = Buffer.from(code.bytesHex, 'hex');
  assert.equal(raw.length, code.length);
  assert.equal(sha(raw), code.sha256);
};

test('Sparkforged native manager constructs and invokes the captured type33 callback through both guards', () => {
  for (const dep of [...proof.dependencies, ...proof.manager.dependencies, proof.counters.dependency, ...proof.targets.dependencies]) assert.equal(sha(read(dep.path)), dep.sha256);
  const manager = proof.manager;
  for (const capture of [manager.typedMethod, manager.typedAttribute]) assert.equal(sha(Buffer.from(capture.bytesHex, 'hex')), capture.receipt.sha256);
  const attribute = Buffer.from(manager.typedAttribute.bytesHex, 'hex');
  assert.deepEqual([attribute.readUInt32LE(8), attribute.readUInt32LE(12)], [1, 33]);
  assert.equal(manager.memcpyRelocation.symbol, 'memcpy');
  assert.deepEqual(manager.fixtures.map(f => f.returned), [1, 1, 1, 0, 0]);
  assert.deepEqual(manager.fixtures.map(f => f.events.map(e => e.kind)), [
    ['memcpy', 'actualFunction33Callback', 'findHolderKey', 'registerHolderKey'],
    ['memcpy', 'actualFunction33Callback'],
    ['memcpy', 'actualFunction33Callback', 'removeHolderKey'],
    [], ['memcpy'],
  ]);
  for (const f of manager.fixtures) {
    const raw = Buffer.from(f.managerEntryBytesHex, 'hex');
    assert.equal(raw.length, 105);
    assert.equal(raw[104], Number(f.input.registeredSourceMethod7));
    if (f.input.registeredSourceMethod7) assert.equal(raw.readBigUInt64LE(0x20), 0x4134980n);
    for (const e of f.events) if (e.kind === 'memcpy') assert.equal(e.bytes, 104);
  }
  for (const code of manager.code) authenticate(code);
});

test('Sparkforged completed native pool return suppresses stale listeners while retaining their bucket entries', () => {
  const cleanup = proof.cleanup;
  assert.deepEqual([cleanup.poolReturn.initialGeneration, cleanup.poolReturn.finalGeneration], [7, 0]);
  assert.deepEqual(cleanup.poolReturn.events.map(e => e.kind), ['virtual38Reset', 'poolAppend']);
  assert.equal(cleanup.fixtures.length, 6);
  for (const f of cleanup.fixtures) {
    const recycled = f.input.completedPoolReturn;
    assert.equal(f.bucketCount, 1);
    assert.equal(f.retainedGeneration, 7);
    assert.equal(f.buffGeneration, recycled ? 0 : 7);
    assert.equal(f.requests.length, Number(!recycled));
    assert.equal(f.removalRequests.length, Number(!recycled));
    assert.equal(f.returnedDamage, 66);
    if (!recycled) assert.equal(f.requests[0].childCombineId, 911351);
  }
  for (const code of cleanup.poolReturn.code) authenticate(code);
  assert.match(cleanup.limits.join(' '), /not immediate key33 deletion/);
});

test('Sparkforged native reset clears poisoned counters and admitted arrivals increment through three', () => {
  const counters = proof.counters;
  assert.deepEqual(counters.resetFixture.fieldsAfter, {'0x110': 0, '0x114': 0, '0x174': 0, '0x17c': 0});
  assert.equal(counters.resetFixture.stop118, false);
  assert.equal(counters.resetFixture.continue178, false);
  assert.deepEqual(counters.arrivalCountFixtures.map(f => [f.countInput, f.countAfter, f.stopCondition]), [[0, 1, false], [1, 2, false], [2, 3, false], [3, 3, false], [3, 3, true]]);
  assert.deepEqual(counters.arrivalCountFixtures.map(f => f.requests.filter(r => r.kind === 'arrival dispatch').map(r => r.count)), [[1], [2], [3], [], []]);
  assert.deepEqual(counters.arrivalCountFixtures[0].requests.map(r => r.kind), ['insert hit history', 'arrival dispatch']);
  for (const code of counters.code) authenticate(code);
  assert.match(counters.limits.join(' '), /Earlier motion\/reach\/collision conditions are not executed/);
});

test('Sparkforged whole selector preserves hero priority, nearest bucket choice, ties and per-target count', () => {
  const cases = proof.targets.fixtures;
  assert.deepEqual(cases.slice(0, 7).map(f => f.selectedIndex), [0, 1, 0, 1, 0, 1, 0]);
  assert.deepEqual(cases[3].types, [1, 0]);
  assert.deepEqual(cases[3].distances, [1000, 4000]);
  assert.deepEqual(cases[5].history, {'0': 1});
  assert.deepEqual(cases[6].history, {'0': 0});
  assert.equal(cases[9].heroPriority, false);
  assert.equal(cases[9].selectedIndex, 0);
  assert.equal(proof.targets.policy.selectedMaxTargetCount, 1);
  assert.equal(proof.targets.policy.equalDistance, 'first supplied enumeration entry retained');
});

test('Sparkforged original radius is strict and organ/filter rejection precedes selection', () => {
  const cases = proof.targets.fixtures;
  assert.deepEqual(cases[7].distances, [5000, 4999]);
  assert.equal(cases[7].selectedIndex, 1);
  assert.deepEqual(cases[8].distances, [5000, 5001]);
  assert.equal(cases[8].selectedIndex, '0x0');
  assert.deepEqual(cases[10].types, [2, 1]);
  assert.equal(cases[10].selectedIndex, 1);
  assert.deepEqual(cases[11].rejected, [0]);
  assert.equal(cases[11].selectedIndex, 1);
  assert.deepEqual(cases.slice(12).map(f => [f.vertical, f.selectedIndex]), [[[1000000, 0], 0], [[0, -1000000], 1], [[1000000, 0], 0]]);
  for (const code of proof.targets.code) authenticate(code);
  assert.equal(proof.fixtureContract.targetCalls, 0);
  assert.equal(proof.fixtureContract.actualMovement, false);
  assert.equal(proof.fixtureContract.sourceCandidateEnumeration, false);
});

test('Sparkforged original search center uses valid explicit handle then cached target then mover', () => {
  assert.deepEqual(proof.targets.searchCenterFixtures.map(f => [f.kind, f.selectedHandleOffset]), [
    ['valid98', '0x98'], ['missing98', '0x80'], ['stale98', '0x80'], ['missing98and80', '0x68'], ['bothstale', '0x68'],
  ]);
  assert.match(proof.targets.searchCenterPolicy, /caches selected candidate into80/);
  assert.match(proof.targets.searchCenterPolicy, /searchCenterId−1 leaves98 invalid/);
});
