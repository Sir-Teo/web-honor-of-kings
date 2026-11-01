import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation, withSeed} from '../scripts/simulation.mjs';
const {AngelaS2SlowScenario: Scenario} = await compileSimulation("export{AngelaS2SlowScenario}from'../tools/interaction/angela-s2-slow-scenario';");

test('real cast enters control with the full66ms birth frame exactly once, without Actor aging', () => withSeed(42, () => {
  const scene = new Scenario(1), game = scene.game;
  assert.equal(scene.command('cast-s2'), 'S2 accepted');
  let birth;
  for (let i = 0; i < 30 && !birth; i++) {
    game.updateNativeLogic(66);
    const control = game.renderState().angelaControl.targets[0];
    if (control?.contributions) birth = control;
    game.updateNativeActors(66);
    if (birth) assert.deepEqual(game.renderState().angelaControl.targets[0], birth);
  }
  assert.ok(birth); assert.equal(birth.effects[0].currentMs, 66);
  assert.equal(game.isStunned(game.player), true); assert.equal(game.player.stun, 0);
  game.updateNativeLogic(66); game.updateNativeActors(66);
  assert.equal(game.renderState().angelaControl.targets[0].effects[0].currentMs, 132);
}));
test('pending zero-time control enters on Action, interrupts under the selected policy, and leaves HP alone', () => {
  const game = new Scenario(1).game, target = game.player, source = game.units[1];
  target.channel = 2; const hp = target.hp;
  game.enterCinderControl(source, target, 0);
  game.advanceActors(.5, 500, false);
  assert.equal(game.cinderControls.get(target).inspect().effects[0].currentMs, 0);
  assert.equal(game.isStunned(target), false); assert.equal(target.channel, 1.5);
  game.advanceActions(.001, 1, false);
  assert.equal(game.isStunned(target), true); assert.equal(target.channel, 0); assert.equal(target.hp, hp);
  game.advanceActors(.5, 500, false);
  assert.equal(game.cinderControls.get(target).inspect().effects[0].currentMs, 1);
});
test('Game stop drain retires an old caster context while preserving replacement and unrelated control', () => {
  const game = new Scenario(1).game, target = game.player, source = game.units[1];
  game.enterCinderControl(source, target, 900); game.enterCinderControl(target, target, 66);
  assert.equal(game.cinderControls.get(target).inspect().contributions, 2);
  game.flushAngelaActionStops('post');
  assert.equal(game.cinderControls.get(target).inspect().contributions, 1);
  target.stun = 2;
  game.advanceActions(.935, 935, false);
  assert.equal(game.cinderControls.get(target).blocksAbilities(), false);
  assert.equal(game.isStunned(target), true); assert.equal(target.stun, 2);
});
test('accepted control survives source death and target death removes only its own generation', () => {
  const game = new Scenario(1).game, target = game.player, source = game.units[1];
  game.enterCinderControl(source, target, 66); source.dead = true;
  game.advanceActions(.066, 66, false); assert.equal(game.isStunned(target), true);
  target.dead = true; game.advanceActions(.066, 66, false);
  assert.equal(game.cinderControls.has(target), false);
  target.dead = false; assert.equal(game.isStunned(target), false);
});
