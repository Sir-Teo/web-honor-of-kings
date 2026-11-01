import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {NATIVE_FOUNTAIN_PROFILE: P, NATIVE_FOUNTAIN_SOURCE: sources, nativeFountainContainsRaw, createNativeFountainClock, advanceNativeFountainClock} = await compileSimulation(
  "export*from'./native-fountain';export*from'./native-fountain-profile';");
const hash = b => createHash('sha256').update(b).digest('hex');
const source = JSON.parse(await readFile('public/reference/native-combat/fountain-source.json'));
const range = JSON.parse(await readFile('public/reference/native-combat/fountain-range.json'));
const timing = JSON.parse(await readFile('public/reference/native-combat/fountain-timing.json'));
test('compact fountain profile pins four source proofs and both configured scene variants agree on healing inputs', async () => {
  for (const entry of sources) assert.equal(hash(await readFile('public' + entry.url)), entry.sha256, entry.url);
  for (const proof of [source, range]) {
    assert.equal(hash(await readFile(proof.generator.path)), proof.generator.sha256);
    for (const dep of proof.dependencies) assert.equal(hash(await readFile(dep.path)), dep.sha256, dep.path);
  }
  for (const row of source.scenes) {
    assert.deepEqual(row.areas.map(a => a.component.data.TargetActorCamps[0]).sort(), [1, 2]);
    for (const area of row.areas) {
      assert.equal(area.component.data.TriggerActions[0].UpdateUniqueId, P.combineId);
      assert.equal(area.component.data.Radius, P.radiusRaw); assert.equal(area.component.data.UpdateInterval, P.intervalMs);
    }
  }
  assert.equal(source.program.key, 'f987a2b8cb8fdccf'); assert.equal(source.actorInfo.key, '75f8e0d707e9fded');
  assert.deepEqual(P.areas.map(a => a.sourceCfgId), [21, 35]);
});
test('range helper matches every original whole-query fixture, including strict tangency, Y independence and signed32 wrapping', () => {
  for (const fixture of range.fixtures) {
    const [x, , z] = fixture.center;
    const selected = fixture.candidates.flatMap((candidate, index) => candidate.filterAccepted !== false && nativeFountainContainsRaw({x, z}, {x: candidate.point[0], z: candidate.point[2]}) ? [index] : []).slice(0, fixture.queryLimit);
    assert.deepEqual(selected, fixture.selectedIndices);
  }
  for (const code of range.code) assert.equal(hash(Buffer.from(code.bytesHex, 'hex')), code.sha256);
  assert.throws(() => nativeFountainContainsRaw({x: 0, z: 0}, {x: Infinity, z: 0}), RangeError);
});
test('selected uncapped250ms clock reproduces original traces and keeps independent global area clocks', () => {
  for (const name of ['paired66-cadence', 'exact-interval', 'overshoot-discard', 'partial-then-large', 'prepared-zero-countdown']) {
    const fixture = timing.fixtures.find(f => f.name === name); assert.ok(fixture, name);
    const clock = createNativeFountainClock(); clock.remainingMs = fixture.trace[0].beforeRemainingMs;
    for (const native of fixture.trace) {
      const query = advanceNativeFountainClock(clock, native.deltaMs);
      assert.equal(query, native.events.some(e => e.operation === 'query'));
      assert.equal(clock.remainingMs, native.remainingMs); assert.equal(clock.queries, native.updateCount);
    }
  }
  const first = createNativeFountainClock(), second = createNativeFountainClock();
  advanceNativeFountainClock(first, 249); assert.equal(second.remainingMs, 250);
  for (const delta of [-1, 0.5, 1001]) assert.throws(() => advanceNativeFountainClock(first, delta), RangeError);
});
