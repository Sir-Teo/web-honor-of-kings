import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSimulation, simulate, heroes} from '../scripts/simulation.mjs';

const {Game} = await loadSimulation();
for (const hero of heroes) test(`${hero}: lightweight scene agrees with full diagnostics and stays read-only`, () => {
  const current = simulate(Game, {hero, seconds: 60, seed: 17});
  const full = current.game.renderState(), scene = current.game.sceneState();
  for (const key of Object.keys(scene)) assert.deepEqual(scene[key], full[key], key);
  assert.ok(!('angelaR' in scene));
  assert.equal(current.game.matchResult, current.game.snapshot().result);
  const before = current.game.renderState();
  for (let i = 0; i < 10; i++) current.game.sceneState();
  assert.deepEqual(current.game.renderState(), before, 'scene projection must remain read-only');
});
