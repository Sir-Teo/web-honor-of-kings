import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';

const {Game, sourceToSimulation} = await compileSimulation("export {Game} from './game'; export {sourceToSimulation} from './native-layout';");
function scene() {
  const game = new Game('arthur');
  game.units = [game.player];
  const origin = game.movementRawPosition(game.player.pos);
  const at = (x, z = 0) => sourceToSimulation({x: (origin.x + x) / 1000, z: (origin.z + z) / 1000});
  return {game, at};
}

test('target search preserves enemy roles, dead exclusion and stable equal-distance order', () => {
  const {game, at} = scene(), player = game.player;
  game.createUnit('hero', 'blue', at(10));
  game.createUnit('hero', 'red', at(20), {dead: true});
  game.createUnit('monster', 'red', at(30));
  const neutral = game.createUnit('monster', 'neutral', at(40));
  const first = game.createUnit('hero', 'red', at(100));
  const second = game.createUnit('hero', 'red', at(100));
  assert.equal(game.nearestBasicEnemy(player), neutral);
  assert.equal(game.nearestBasicEnemy(player, unit => unit.kind === 'hero'), first);
  first.dead = true;
  assert.equal(game.nearestBasicEnemy(player, unit => unit.kind === 'hero'), second);
  second.team = 'blue';
  assert.equal(game.nearestBasicEnemy(player, unit => unit.kind === 'hero'), undefined);
  neutral.dead = true;
  assert.equal(game.nearestBasicEnemy(player), undefined);
});

test('surface-distance search and configured center-distance search retain distinct rankings', () => {
  const {game, at} = scene(), player = game.player;
  const near = game.createUnit('hero', 'red', at(1000), {radius: 1});
  const large = game.createUnit('hero', 'red', at(1100), {radius: 100});
  assert.equal(game.nearestBasicEnemy(player), near);
  assert.equal(game.nearestEnemy(player, 1000), large);
  large.dead = true;
  assert.equal(game.nearestEnemy(player, 1000), near);
});

test('filtered structure search observes tower destruction and newly exposed crystal immediately', () => {
  const {game, at} = scene(), player = game.player;
  const base = game.createUnit('base', 'red', at(10));
  const inner = game.createUnit('tower', 'red', at(20), {lane: 'mid', towerOrder: 1});
  const outer = game.createUnit('tower', 'red', at(30), {lane: 'mid', towerOrder: 2});
  // Keep all lanes protected until the mid lane is cleared.
  game.createUnit('tower', 'red', at(50000), {lane: 'top'});
  game.createUnit('tower', 'red', at(50000), {lane: 'bottom'});
  const structure = unit => unit.kind === 'tower' || unit.kind === 'base';
  assert.equal(game.nearestBasicEnemy(player, structure), outer);
  assert.equal(game.nearestEnemy(player, 1000, structure), outer);
  outer.dead = true;
  assert.equal(game.nearestBasicEnemy(player, structure), inner);
  inner.dead = true;
  assert.equal(game.nearestBasicEnemy(player, structure), base);
  assert.equal(game.nearestEnemy(player, 1000, structure), base);
});
