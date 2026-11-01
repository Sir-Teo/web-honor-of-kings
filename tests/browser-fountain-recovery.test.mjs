import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSimulation} from '../scripts/simulation.mjs';
const {Game, sourceToSimulation, NATIVE_FOUNTAIN_PROFILE: P, NATIVE_WAVE_UNITS, FountainScenario} = await compileSimulation(
  "export{Game}from'./game';export{sourceToSimulation}from'./native-layout';export*from'./native-fountain-profile';export{NATIVE_WAVE_UNITS}from'./native-wave-profile';export{FountainScenario}from'../tools/interaction/fountain-scenario';");
const position = (camp = 1, dx = 0, dz = 0) => {
  const {centerRaw: c} = P.areas.find(a => a.camp === camp);
  return sourceToSimulation({x: (c.x + dx) / 1000, z: (c.z + dz) / 1000});
};
function fixture(hero = 'angela') {
  const g = new Game(hero), p = g.player;
  g.units = [p]; p.pos = position(); p.hp = 100; p.mana = 0;
  for (const method of ['updatePlayer', 'updateBot', 'advanceHeroRegeneration', 'advanceManaRegeneration', 'deliverArthurPassive', 'advanceArthurPassiveActions']) g[method] = () => {};
  g.waveScheduler = {update: () => [], nextBatchSeconds: Infinity}; g.jungleCamps.advanceTo = () => [];
  return {g, p, tick(ms = 66) {g.updateNativeLogic(ms); g.updateNativeActors(ms);}, state: () => g.renderState().fountain};
}
test('all heroes receive integer max-HP packets on the fourth66ms visit; only Magic heroes receive mana', () => {
  for (const hero of ['angela', 'arthur', 'hou-yi']) {
    const f = fixture(hero);
    for (let i = 0; i < 3; i++) f.tick();
    assert.equal(f.p.hp, 100); assert.equal(f.p.mana, 0);
    f.tick(); assert.equal(f.p.hp, 100 + Math.trunc(f.p.maxHp * .05));
    assert.equal(f.p.mana, hero === 'arthur' ? 0 : Math.trunc(f.p.maxMana * .05));
    assert.equal(f.state().hpPackets, 1); assert.equal(f.state().manaPackets, hero === 'arthur' ? 0 : 1);
    assert.equal(f.state().areas[0].clock.remainingMs, 250);
  }
});
test('empty queries age the global clock; entering or leaving does not restart it or catch up overshoot', () => {
  const f = fixture(); f.p.pos = position(1, 7000); f.tick(1000);
  assert.equal(f.state().areas[0].clock.queries, 1); assert.equal(f.state().hpPackets, 0);
  f.tick(200); f.p.pos = position(); f.tick(49); assert.equal(f.p.hp, 100);
  f.tick(1); assert.equal(f.state().hpPackets, 1);
  f.p.pos = position(1, 7000); f.tick(249); f.p.pos = position(); f.tick(1);
  assert.equal(f.state().hpPackets, 2); assert.equal(f.state().areas[0].clock.queries, 3);
});
test('source XZ point region is strict, independent of recipient radius, elevation and relocated spawn', () => {
  for (const [dx, dz, accepted] of [[5999, 0, true], [6000, 0, false], [-6000, 0, false], [3600, 4800, false], [3599, 4800, true]]) {
    const f = fixture(); f.p.pos = position(1, dx, dz); f.p.radius = 1000; f.p.elevation = 100000;
    f.tick(250); assert.equal(f.state().hpPackets, accepted ? 1 : 0, `${dx},${dz}`);
  }
  const f = fixture(); f.p.spawn = position(1, 9000); f.p.pos = {...f.p.spawn}; f.tick(250);
  assert.equal(f.p.hp, 100, 'own spawn is not the source healing region');
});
test('each region selects its configured camp, excludes organs and admits configured creeps', () => {
  const f = fixture(); f.p.pos = position(2);
  const red = f.g.createUnit('hero', 'red', position(2), {heroId: 'hou-yi', hp: 100});
  const organ = f.g.createUnit('tower', 'red', position(2), {hp: 100});
  const creep = f.g.createUnit('minion', 'red', position(2), {hp: 100, maxHp: 1000, nativeUnitKey: Object.keys(NATIVE_WAVE_UNITS)[0]});
  // World delivery alone isolates the source role filter from creep AI/stats.
  f.g.updateNativeLogic(250);
  assert.equal(f.p.hp, 100); assert.ok(red.hp > 100); assert.equal(organ.hp, 100); assert.equal(creep.hp, 150);
});
test('dead candidates consume the forty-entry query budget before ignore-death filtering', () => {
  const f = fixture(); f.p.dead = true;
  for (let i = 0; i < 39; i++) f.g.createUnit('hero', 'blue', position(), {heroId: 'angela', hp: 100, dead: true});
  const overflow = f.g.createUnit('hero', 'blue', position(), {heroId: 'angela', hp: 100});
  f.g.updateNativeLogic(250);
  assert.equal(overflow.hp, 100); assert.equal(f.state().candidateVisits, 40); assert.equal(f.state().hpPackets, 0);
});
test('packets resample maximum stats, cap at integer maxima and report the explicit fractional bridge', () => {
  const f = fixture(); f.p.maxHp = 1000.75; f.p.hp = 990.75; f.p.maxMana = 601.75; f.p.mana = 590.75;
  f.tick(250); assert.equal(f.p.hp, 1000); assert.equal(f.p.mana, 601);
  f.tick(250); assert.equal(f.state().hpPackets, 2); assert.equal(f.state().manaPackets, 2);
  f.p.maxHp = 2000; f.p.hp = 100; f.p.maxMana = 640; f.p.mana = 0;
  f.tick(250); assert.equal(f.p.hp, 200); assert.equal(f.p.mana, 32);
  f.p.hp = 2000.5; f.p.mana = 640.25; f.tick(250);
  assert.equal(f.p.hp, 2000); assert.equal(f.p.mana, 640); assert.equal(f.state().integerBridgeLoss, .75);
});
test('World owns the fountain clock; Action/render/Actor-only calls and pause cannot advance it', () => {
  const f = fixture();
  for (let i = 0; i < 10; i++) {f.g.observeRenderDelta(.1); f.g.advanceActions(.066, 66, true); f.g.updateNativeActors(66);}
  assert.equal(f.state().areas[0].clock.remainingMs, 250); assert.equal(f.p.hp, 100);
  f.tick(200); f.g.setPaused(true); for (let i = 0; i < 10; i++) f.tick(66);
  assert.equal(f.state().areas[0].clock.remainingMs, 50);
  f.g.setPaused(false); f.g.updateNativeLogic(50); assert.equal(f.state().hpPackets, 1);
  f.g.setPaused(true); f.g.updateNativeActors(50); assert.equal(f.state().hpPackets, 1);
});
test('lab isolates fountain recovery and resource controls for all three heroes', () => {
  for (const hero of ['angela', 'arthur', 'hou-yi']) {
    const scene = new FountainScenario(hero), step = () => {scene.prepareInput(); scene.game.updateNativeLogic(66); scene.game.updateNativeActors(66);};
    for (let i = 0; i < 4; i++) step();
    assert.equal(scene.report().hpPackets, 1); assert.equal(scene.report().health, 100 + Math.trunc(scene.report().maximumHealth * .05));
    scene.command('leave-fountain'); for (let i = 0; i < 16; i++) step();
    assert.equal(scene.report().hpPackets, 1); scene.command('drain-resources'); assert.equal(scene.report().health, 100);
    scene.command('enter-fountain'); for (let i = 0; i < 4; i++) step(); assert.equal(scene.report().hpPackets, 2);
  }
});
test('lab enter/leave/drain replay preserves full world and fountain diagnostics', async () => {
  const {withSeed} = await import('../scripts/simulation.mjs');
  const run = () => withSeed(42, () => {
    const scene = new FountainScenario('angela');
    for (let i = 0; i < 48; i++) {
      if (i === 3) scene.command('leave-fountain'); if (i === 13) scene.command('enter-fountain'); if (i === 20) scene.command('drain-resources');
      scene.prepareInput(); scene.game.updateNativeLogic(66); scene.game.updateNativeActors(66);
    }
    return {world: scene.game.sceneState(), hud: scene.game.snapshot(), fountain: scene.report()};
  });
  assert.deepEqual(run(), run());
});
