import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const bytes = await readFile('public/reference/native-combat/fountain-timing.json'), proof = JSON.parse(bytes);
const hash = b => createHash('sha256').update(b).digest('hex');
const at = name => proof.fixtures.find(f => f.name === name);
const queries = fixture => fixture.trace.flatMap((step, i) => step.events.some(e => e.operation === 'query') ? [i + 1] : []);

test('fountain local timer proof pins source configuration, exact original bytes and generator', async () => {
  assert.equal(hash(bytes), 'ed96d389a377b6f35d983b8dfce8529d877240cabc554f2b3878069d24d86c0e');
  for (const entry of [proof.generator, ...proof.dependencies]) assert.equal(hash(await readFile(entry.path)), entry.sha256, entry.path);
  for (const code of proof.code) assert.equal(hash(Buffer.from(code.bytesHex, 'hex')), code.sha256);
  assert.deepEqual(proof.initializationPrefixes.map(p => [p.intervalMs, p.remainingMs, p.stoppedAtRva]), [[0, 0, '0x3690398'], [250, 250, '0x3690398'], [500, 500, '0x3690398']]);
  assert.equal(proof.bindings['0x4b363f8'], '0x3691234');
});
test('original250ms countdown fires at equality once, discards overshoot and reaches264ms on66ms visits', () => {
  assert.deepEqual(at('zero-before-first-due').trace.map(s => [s.remainingMs, s.updateCount]), [[250, 0]]);
  assert.deepEqual(queries(at('paired66-cadence')), [4, 8]);
  assert.deepEqual(at('paired66-cadence').trace.map(s => s.remainingMs), [184, 118, 52, 250, 184, 118, 52, 250]);
  assert.deepEqual(queries(at('equality-and-zero')), [3, 5]);
  assert.deepEqual(at('overshoot-discard').trace.map(s => [s.remainingMs, s.updateCount]), [[250, 1], [250, 1], [1, 1], [250, 2]]);
  assert.deepEqual(queries(at('partial-then-large')), [2]);
  assert.equal(at('prepared-zero-countdown').trace[0].updateCount, 1, 'zero delta is not a universal no-update guard');
});
test('empty queries still consume one global area update; caps freeze the clock and supplied targets retain vector order', () => {
  assert.equal(at('exact-interval').trace[0].updateCount, 1);
  assert.deepEqual(at('exact-interval').trace[0].events.map(e => e.operation), ['query']);
  const capped = at('already-capped').trace[0];
  assert.equal(capped.remainingMs, 250); assert.equal(capped.updateCount, 1); assert.deepEqual(capped.events, []);
  assert.deepEqual(at('becomes-capped').trace.map(s => [s.remainingMs, s.updateCount, s.deactivated]), [[250, 1, true], [250, 1, true]]);
  assert.deepEqual(at('two-target-workers').trace[0].events.filter(e => e.operation === 'target-worker').map(e => e.index), [0, 1]);
});
