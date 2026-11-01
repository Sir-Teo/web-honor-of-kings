import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSimulation, simulate, withSeed, heroes} from '../scripts/simulation.mjs';

const {Game} = await loadSimulation();
for (const hero of heroes) test(`${hero}: seeded full-world simulation replays and pairs native phases`, () => {
  const first = simulate(Game, {hero, seconds: 20, seed: 42});
  const second = simulate(Game, {hero, seconds: 20, seed: 42});
  assert.equal(first.report.digest, second.report.digest);
  assert.equal(first.game.renderState().frame.pendingActorMs, null);
  assert.equal(first.game.renderState().frame.logicFrames, first.game.renderState().frame.actorFrames);
  assert.ok(first.report.simulatedSeconds >= 20);
  assert.ok(first.report.units > 10, 'lane waves and jungle must run');
  const before = first.game.renderState();
  first.game.setPaused(true);
  first.game.updateNativeLogic(66); first.game.updateNativeActors(66);
  assert.deepEqual(first.game.renderState(), before);
});
test('scenario RNG scope restores the host RNG after success or failure', () => {
  const original = Math.random;
  const a = withSeed(1, () => [Math.random(), Math.random()]);
  assert.deepEqual(withSeed(1, () => [Math.random(), Math.random()]), a);
  assert.throws(() => withSeed(1, () => { throw new Error('scenario failed'); }), /scenario failed/);
  assert.equal(Math.random, original);
});
