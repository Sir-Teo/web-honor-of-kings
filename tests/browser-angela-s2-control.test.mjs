import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {BrowserAngelaS2Control: Control, ANGELA_S2_CONTROL_SOURCE: source} = await compileSimulation("export * from './browser-angela-s2-control';");
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

test('control lifecycle is bound to original row, native fixtures and generator inputs', async () => {
  const bytes = await readFile('public' + source.url);
  assert.equal(hash(bytes), source.sha256);
  const proof = JSON.parse(bytes);
  for (const entry of [proof.generator, ...proof.harnessInputs, ...proof.dependencies]) assert.equal(hash(await readFile(entry.path)), entry.sha256, entry.path);
  for (const entry of proof.code) assert.equal(hash(Buffer.from(entry.bytesHex, 'hex')), entry.sha256);
  assert.deepEqual(Object.values(proof.row.fields), [142291, 4, 1, 1000, 1, 0]);
  assert.deepEqual(proof.admissionFixtures.map(f => f.events.filter(e => e.operation === 'stopOld').map(e => e.index)), [[], [0], [1, 0], [], [], [], []]);
  assert.deepEqual(proof.startupFixtures.map(f => f.calls.find(e => e.operation === 'initial-update').delta), [0, 1, 66, 1000]);
  assert.deepEqual(proof.completionFixtures.at(-1).events, [['tracks', 1000], ['request-stop', 0]]);
});
test('zero waits, full positive birth frame enters, exact1000 holds, and crossing queues own Leave', () => {
  const control = new Control('target:1');
  control.apply(1, 'source:1', 0); assert.equal(control.blocksAbilities(), false);
  control.advance(66); assert.equal(control.remainingActionMs(), 934);
  control.advance(934); assert.equal(control.blocksAbilities(), true); assert.equal(control.remainingActionMs(), 0);
  control.advance(1); assert.equal(control.blocksAbilities(), true);
  assert.equal(control.inspect().effects[0].stopRequested, true);
  control.flushStops(); control.flushStops(); assert.equal(control.blocksAbilities(), false);
  assert.deepEqual(control.inspect().effects, []);
});
test('rule4 replaces across casters while retaining the old contribution until the shared drain', () => {
  const control = new Control('target:1');
  control.apply(1, 'source:1', 700); control.apply(2, 'other:1', 66);
  assert.equal(control.inspect().contributions, 2);
  assert.equal(control.inspect().effects[0].stopRequested, true);
  control.flushStops(); assert.equal(control.inspect().contributions, 1);
  assert.equal(control.inspect().effects[0].sourceId, 2); assert.equal(control.remainingActionMs(), 934);
  control.apply(3, 'third:1', 0); control.flushStops(); assert.equal(control.blocksAbilities(), false);
  control.advance(1); assert.equal(control.inspect().contributions, 1);
});
test('owner loss drains entered and pending contexts once, without allowing stopped children to enter', () => {
  const control = new Control('target:1');
  control.apply(1, 'source:1', 66); control.apply(2, 'other:1', 0);
  control.requestOwnerLoss(); control.advance(66); control.flushStops(); control.flushStops();
  assert.equal(control.inspect().contributions, 0); assert.equal(control.blocksAbilities(), false);
  assert.deepEqual(control.inspect().effects, []);
});
test('invalid identities and Action deltas reject before mutating controls', () => {
  assert.throws(() => new Control(''), RangeError);
  const control = new Control('target:1'); control.apply(1, 'source:1', 66);
  const before = control.inspect();
  for (const ms of [-1, 0.5, 1001, NaN]) assert.throws(() => control.apply(1, 'source:1', ms), RangeError);
  assert.throws(() => control.apply(0, '', 66), RangeError);
  assert.deepEqual(control.inspect(), before);
});
