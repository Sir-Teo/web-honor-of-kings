import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';

const {Game, sourceToSimulation} = await compileSimulation("export{Game}from'./game';export{sourceToSimulation}from'./native-layout';");
function fixture(rank = 1) {
  const g = new Game('angela'), p = g.player;
  p.pos = sourceToSimulation({x: 0, z: 0}); p.level = 15; p.skillRanks = [1, rank, 1];
  p.mana = p.maxMana = 10000; g.units = [p];
  const target = g.createUnit('hero', 'red', sourceToSimulation({x: .5, z: 0}), {
    heroId: 'arthur', hp: 50000, maxHp: 50000, magicArmor: 0, speed: 3600,
  });
  g.updatePlayer = () => {}; g.updateBot = () => {};
  g.advanceHeroRegeneration = () => {}; g.advanceManaRegeneration = () => {}; g.deliverArthurPassive = () => {};
  g.jungleCamps.advanceTo = () => []; g.waveScheduler = {update: () => [], nextBatchSeconds: Infinity};
  g.setInput({move: {x: 0, y: 0}, aim: {x: 1, y: 0}, pointerWorld: target.pos, attack: false});
  const pool = () => g.cinderPool({pos: {...target.pos}, source: p.id, team: 'blue', damage: 100, damageType: 1, color: '#f90'}, undefined, {x: 1000, y: 0, z: 0});
  return {g, p, target, pool, action: ms => g.advanceActions(ms / 1000, ms, false),
    view: () => g.renderState().angelaSlow, state: () => g.angelaS2Slows.get(target).model.inspect()};
}

test('actual pool hits apply rank-scaled additive movement and keep the old generic slow timer empty', () => {
  for (const [rank, expected] of [[1, 2520], [3, 2088], [6, 1440]]) {
    const f = fixture(rank); f.pool(); f.action(66);
    assert.equal(f.g.moveSpeed(f.target), expected);
    assert.equal(f.target.slow, 0);
    assert.equal(f.state().effects[0].currentMs, 66, 'fresh immediate effect receives the full Action frame once');
    assert.equal(f.view().auxiliaryAdds, 1);
  }
});

test('slow composes with boots, equipment and Afterglow without overwriting independent contributions', () => {
  const f = fixture(); f.target.bootFlatMovementRaw = 300; f.target.itemMoveSpeedBasisRaw = 500;
  f.g.enterAfterglowSlow(f.p, f.target, 169290, 1); f.pool(); f.action(66); f.g.areas = [];
  assert.equal(f.g.moveSpeed(f.target), 2437);
  f.action(1000); f.action(434); assert.equal(f.g.moveSpeed(f.target), 2437);
  f.action(1); assert.equal(f.g.moveSpeed(f.target), 3607);
  f.target.bootFlatMovementRaw = 0; assert.equal(f.g.moveSpeed(f.target), 3330);
});

test('same-ID cross-caster replacement restores only the old saved contribution at the next drain', () => {
  const f = fixture(); f.pool(); f.action(66); f.g.areas = [];
  const other = f.g.createUnit('hero', 'blue', {...f.p.pos}, {heroId: 'angela', skillRanks: [1, 6, 1]});
  f.g.enterAngelaS2Slow(other, f.target, 66);
  assert.equal(f.state().percent64, -9000);
  f.action(0);
  assert.equal(f.state().percent64, -6000); assert.equal(f.state().effects.length, 1);
  assert.equal(f.state().effects[0].sourceId, other.id);
  assert.equal(f.g.moveSpeed(f.target), 1440);
});

test('Actor time and pause do not expire the Action-owned slow; equality1500 remains live', () => {
  const f = fixture(); f.pool(); f.action(66); f.g.areas = [];
  f.g.advanceActors(3, 3000, false); assert.equal(f.state().effects[0].currentMs, 66);
  f.g.setPaused(true); assert.equal(f.g.updateNativeLogic(66), false); f.g.update(.04);
  assert.equal(f.state().effects[0].currentMs, 66); f.g.setPaused(false);
  f.action(1000); f.action(434); assert.equal(f.g.moveSpeed(f.target), 2520);
  f.action(1); assert.equal(f.g.moveSpeed(f.target), 3600);
  assert.equal(f.view().auxiliaryRemoves, 1);
});

test('suppression snapshots preserve auxiliary dispatch and do not change when immunity later clears', () => {
  const f = fixture(); f.target.immune = 3; f.pool(); f.action(66); f.g.areas = [];
  assert.equal(f.state().effects[0].snapshot.suppressed, true);
  assert.equal(f.g.moveSpeed(f.target), 3600); assert.equal(f.view().auxiliaryAdds, 1);
  f.target.immune = 0; f.action(66); assert.equal(f.g.moveSpeed(f.target), 3600);
  f.action(1000); f.action(369); assert.equal(f.view().auxiliaryRemoves, 1);
});

test('fresh non-immediate11002 enters on the next Action pass and stops when its slow leaves', () => {
  const f = fixture(); f.pool(); f.action(66); f.g.areas = [];
  assert.equal(f.g.houYiUltimateDiagnostics.particleEnters, 0);
  f.action(1); assert.equal(f.g.houYiUltimateDiagnostics.particleEnters, 1);
  f.action(1000); f.action(434);
  // Its owning slow has queued cleanup after the shared auxiliary pass.
  assert.equal(f.g.houYiUltimateAuxiliary[0].stopRequested, true);
  f.action(0); assert.equal(f.g.houYiUltimateAuxiliary.length, 0);
  assert.equal(f.g.houYiUltimateDiagnostics.particleLeaves, 1);
});

test('accepted effects outlive caster death and target-generation cleanup cannot affect a new life', () => {
  const f = fixture(); f.pool(); f.action(66); f.g.areas = []; f.p.dead = true;
  f.action(1); assert.equal(f.g.moveSpeed(f.target), 2520);
  f.g.jungleActorLives.set(f.target, 2); assert.equal(f.g.moveSpeed(f.target), 3600);
  f.action(0); assert.equal(f.g.angelaS2Slows.has(f.target), false);
});

test('continuous pool reapplication refreshes one layer and eventual cleanup returns to baseline', () => {
  const f = fixture(); f.pool();
  for (let i = 0; i < 30; i++) { f.action(66); assert.equal(f.g.moveSpeed(f.target), 2520); }
  assert.ok(f.state().replacements >= 3); assert.equal(f.state().effects.length, 1);
  f.g.areas = []; f.action(1000); f.action(1000);
  assert.equal(f.g.moveSpeed(f.target), 3600); assert.equal(f.state().effects.length, 0);
});
