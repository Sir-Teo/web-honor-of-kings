import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { transform } from 'esbuild';
const raw = await readFile(new URL('../src/native-angela-repeat.ts', import.meta.url), 'utf8');
const { code } = await transform(raw, { loader: 'ts', format: 'esm' });
const m = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const ordinary = { historyEnabled: false, reflectionActive: false, actionLengthOverride: false,
  actionSpeedOverride: false, completionGateOverride: false, actorLifecycleChanged: false };
const admit = (state, target = 'target-A') => m.admitNativeAngelaRepeatContext(state, target, ordinary);
const consume = (state, id) => m.consumeNativeAngelaRepeatBasis(state, id, ordinary);
const tick = (state, id, delta, events) => m.tickNativeAngelaRepeatContext(state, id, delta, ordinary, events);

test('source proof hashes and strict boundary remain bound to the helper', async () => {
  for (const [name, hash] of [['angela-s1-repeat-completion', m.NATIVE_ANGELA_REPEAT_SOURCE.completionProofSha256],
    ['angela-s1-repeat-lifecycle', m.NATIVE_ANGELA_REPEAT_SOURCE.lifecycleProofSha256]]) {
    const bytes = await readFile(new URL(`../public/reference/native-combat/${name}.json`, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  }
  const proof = JSON.parse(await readFile(new URL('../public/reference/native-combat/angela-s1-repeat-completion.json', import.meta.url)));
  assert.equal(proof.normalCompletion.boundary.stopOnExactLength, false);
  assert.equal(proof.normalCompletion.boundary.dispatchFinalClampedTickBeforeRemoval, true);
});

test('first flag is consumed once; later admissions share target state across casts or casters', () => {
  const empty = m.createNativeAngelaRepeatState();
  const first = admit(empty);
  assert.equal(empty.contexts.length, 0);
  let result = consume(first.state, first.contextId);
  assert.equal(result.basis, 10000);
  assert.equal(consume(result.state, first.contextId).basis, 3000);
  const otherCastOrCaster = admit(result.state);
  assert.equal(consume(otherCastOrCaster.state, otherCastOrCaster.contextId).basis, 3000);
  const anotherTarget = admit(otherCastOrCaster.state, 'target-B');
  assert.equal(consume(anotherTarget.state, anotherTarget.contextId).basis, 10000);
});

test('exact3000 remains counted; strict crossing dispatches final clamped events before removal', () => {
  const first = admit(m.createNativeAngelaRepeatState());
  let state = tick(first.state, first.contextId, 3000, (during, phase) => {
    assert.equal(phase.crossedEnd, false);
    assert.equal(phase.currentActionTimeMs, 3000);
    assert.equal(m.countNativeAngelaRepeatContexts(during, 'target-A'), 1);
    return during;
  });
  assert.equal(state.contexts.length, 1);
  state = tick(state, first.contextId, 66, (during, phase) => {
    assert.equal(phase.crossedEnd, true);
    assert.equal(phase.previousActionTimeMs, 3000);
    assert.equal(phase.currentActionTimeMs, 3000);
    assert.equal(m.countNativeAngelaRepeatContexts(during, 'target-A'), 1);
    return during;
  });
  assert.equal(state.contexts.length, 0);
});

test('independent context lifetimes preserve repeats after the older action finishes', () => {
  const a = admit(m.createNativeAngelaRepeatState());
  let state = consume(a.state, a.contextId).state;
  state = tick(state, a.contextId, 1000);
  const b = admit(state); state = b.state;
  assert.equal(consume(state, b.contextId).basis, 3000);
  state = tick(state, a.contextId, 2100);
  assert.equal(m.countNativeAngelaRepeatContexts(state, 'target-A'), 1);
  const c = admit(state);
  assert.equal(consume(c.state, c.contextId).basis, 3000);
  state = tick(state, b.contextId, 3001);
  assert.equal(state.contexts.length, 0);
  const fresh = admit(state);
  assert.equal(consume(fresh.state, fresh.contextId).basis, 10000);
});

test('unsupported history, reflection, overrides and actor lifecycle changes are rejected', () => {
  for (const key of Object.keys(ordinary)) {
    assert.throws(() => m.admitNativeAngelaRepeatContext(m.createNativeAngelaRepeatState(), 'A', { ...ordinary, [key]: true }), /Unsupported/);
  }
  const first = admit(m.createNativeAngelaRepeatState());
  for (const value of [-1, 0.5, NaN]) assert.throws(() => tick(first.state, first.contextId, value), /integer/);
  assert.throws(() => consume(first.state, 999), /No live/);
});
