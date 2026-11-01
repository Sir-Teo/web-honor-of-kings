import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation, withSeed} from '../scripts/simulation.mjs';

const {AngelaS2SlowScenario: Scenario} = await compileSimulation("export{AngelaS2SlowScenario}from'../tools/interaction/angela-s2-slow-scenario';");
function step(scene, count) {
  for (let i = 0; i < count; i++) {
    scene.prepareInput(); scene.game.updateNativeLogic(66); scene.game.updateNativeActors(66);
  }
}
test('lab scene uses real S2 cast/flight/pool for ranks1/3/6, then expires the accepted slow after pool removal', () => {
  for (const [rank, speed] of [[1, 2520], [3, 2088], [6, 1440]]) withSeed(42, () => {
    const scene = new Scenario(rank);
    assert.equal(scene.command('cast-s2'), 'S2 accepted'); step(scene, 16);
    assert.equal(scene.report().movementRaw, speed);
    assert.equal(scene.report().activePools, 1); assert.ok(scene.report().auxiliaryAdds > 0);
    scene.command('remove-pool'); step(scene, 32);
    assert.equal(scene.report().movementRaw, 3600);
    assert.equal(scene.report().activePools, 0);
  });
});
test('controlled cast/remove/recast command sequence replays with identical Game and slow state', () => {
  const run = () => withSeed(42, () => {
    const scene = new Scenario(3); scene.command('cast-s2'); step(scene, 16);
    scene.command('remove-pool'); step(scene, 500);
    assert.equal(scene.command('cast-s2'), 'S2 accepted'); step(scene, 16);
    assert.equal(scene.report().slowPercent, 42);
    return {scene: scene.game.sceneState(), hud: scene.game.snapshot(), slow: scene.game.renderState().angelaSlow};
  });
  assert.deepEqual(run(), run());
});
