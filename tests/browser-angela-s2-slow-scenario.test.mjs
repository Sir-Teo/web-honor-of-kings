import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation, withSeed} from '../scripts/simulation.mjs';

const {AngelaS2SlowScenario: Scenario, HouYiS2SlowScenario: Afterglow} = await compileSimulation("export{AngelaS2SlowScenario,HouYiS2SlowScenario}from'../tools/interaction/combat-slow-scenario';");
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
    assert.equal(scene.report().activeAreas, 1); assert.ok(scene.report().auxiliaryAdds > 0);
    scene.command('remove-pool'); step(scene, 32);
    assert.equal(scene.report().movementRaw, 3600);
    assert.equal(scene.report().activeAreas, 0);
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
test('Afterglow lab uses real inner/outer cast, independent Action slows and separate expiry at ranks1/3/6', () => {
  for (const [rank, speed] of [[1, 2700], [3, 2340], [6, 1800]]) withSeed(42, () => {
    const scene = new Afterglow(rank);
    assert.equal(scene.command('cast-s2'), 'S2 accepted'); step(scene, 16);
    const report = scene.report();
    assert.equal(report.control.active, false); assert.equal(report.movementRaw, speed);
    assert.equal(report.effects.length, 2); assert.equal(report.auxiliaryAdds, 2);
    assert.deepEqual(report.effects.map(e => e.combineId), [169291, 169290]);
    scene.command('remove-pool'); step(scene, 32);
    assert.equal(scene.report().movementRaw, 3600); assert.equal(scene.report().activeAreas, 0);
    assert.equal(scene.report().auxiliaryRemoves, 2);
  });
});
test('Afterglow lab command replay compares full Game, slow and auxiliary state deterministically', () => {
  const run = () => withSeed(42, () => {
    const scene = new Afterglow(3); scene.command('cast-s2'); step(scene, 16);
    scene.command('remove-pool'); step(scene, 8);
    return {scene: scene.game.sceneState(), hud: scene.game.snapshot(), slow: scene.game.renderState().afterglowSlow, auxiliary: scene.game.renderState().houYiUltimate};
  });
  assert.deepEqual(run(), run());
});
