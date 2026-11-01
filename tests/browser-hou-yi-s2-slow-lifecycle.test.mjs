import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {BrowserHouYiS2Slow: Slow, AFTERGLOW_SLOW_SOURCE: source, Game, sourceToSimulation} = await compileSimulation(
  "export*from'./browser-hou-yi-s2-slow';export{Game}from'./game';export{sourceToSimulation}from'./native-layout';");
const hash = b => createHash('sha256').update(b).digest('hex');
const proof = JSON.parse(await readFile('public' + source.url));
function fixture(input = {rank: 1, resistance44: 0, suppressed: false}) {
  const model = new Slow('target:1'), calls = [];
  const host = {entryInputs: () => input, auxiliary: (phase, sourceId) => calls.push({phase, sourceId})};
  return {model, host, input, calls};
}
function gameFixture() {
  const game = new Game('hou-yi'), player = game.player;
  player.pos = sourceToSimulation({x: -20, z: -20}); player.skillRanks = [1, 1, 1];
  player.mana = player.maxMana = 10000; game.units = [player];
  const target = game.createUnit('hero', 'red', {...player.pos}, {heroId: 'angela', hp: 50000, maxHp: 50000, magicArmor: 0, speed: 3600});
  game.updatePlayer = () => {}; game.updateBot = () => {}; game.advanceHeroRegeneration = () => {};
  game.advanceManaRegeneration = () => {}; game.deliverArthurPassive = () => {};
  game.jungleCamps.advanceTo = () => []; game.waveScheduler = {update: () => [], nextBatchSeconds: Infinity};
  const pair = ms => {game.updateNativeLogic(ms); game.updateNativeActors(ms);};
  return {game, player, target, pair};
}
test('Afterglow exact rows, original staged fixtures and reused handler inputs remain pinned', async () => {
  assert.equal(hash(await readFile('public' + source.url)), source.sha256);
  for (const entry of [proof.generator, ...proof.harnessInputs, ...proof.dependencies]) assert.equal(hash(await readFile(entry.path)), entry.sha256, entry.path);
  for (const row of proof.rows) {
    assert.deepEqual(Object.values(row.fields), [3, 1, 2000, 1, 0]);
    assert.deepEqual(row.admissionFixtures.map(f => f.events.filter(e => e.operation === 'stopOld').map(e => e.index)), [[], [0], [2, 0], [], [], []]);
  }
  assert.deepEqual(proof.completionFixtures.map(f => f.events), [[['tracks', 1999]], [['tracks', 2000]], [['tracks', 2000], ['request-stop', 0]]]);
});
test('both IDs reproduce all original rank/resistance/suppression snapshots and restore saved114', () => {
  for (const row of proof.rows) for (const native of row.fixtures) {
    const f = fixture({rank: native.entry.liveRank, resistance44: native.entry.liveResistance44, suppressed: native.entry.liveSuppressed});
    f.model.apply(row.combineId, 1, 'source:1', 66, f.host);
    assert.equal(f.model.movementPercentBasisPoints(), native.entry.percent64 - 500);
    assert.equal(f.model.inspect().effects[0].savedApplied114, native.entry.savedApplied114);
    f.input.rank = 6; f.input.resistance44 = 9000; f.input.suppressed = !f.input.suppressed;
    f.model.advance(2000, f.host); f.model.flushStops(f.host);
    assert.equal(f.model.movementPercentBasisPoints(), 0);
    assert.deepEqual(f.calls, [{phase: 0, sourceId: 1}, {phase: 2, sourceId: 1}]);
  }
});
test('different IDs stack while cross-caster same-ID replacement retains its old delta until Leave', () => {
  const f = fixture();
  f.model.apply(169290, 1, 'source:1', 66, f.host); f.model.apply(169291, 1, 'source:1', 66, f.host);
  assert.equal(f.model.movementPercentBasisPoints(), -2500);
  f.input.rank = 6; f.model.apply(169291, 2, 'other:1', 66, f.host);
  assert.equal(f.model.movementPercentBasisPoints(), -5000);
  f.model.flushStops(f.host); assert.equal(f.model.movementPercentBasisPoints(), -3750);
  assert.deepEqual(f.model.inspect().effects.map(e => e.combineId), [169290, 169291]);
});
test('zero birth samples on later positive Action entry; exact2000 remains until crossing and drain', () => {
  const f = fixture(); f.model.apply(169290, 1, 'source:1', 0, f.host);
  assert.equal(f.model.movementPercentBasisPoints(), 0); assert.equal(f.calls.length, 0);
  f.input.rank = 3; f.model.advance(66, f.host); assert.equal(f.model.movementPercentBasisPoints(), -1750);
  f.model.advance(1934, f.host); assert.equal(f.model.inspect().effects[0].stopRequested, false);
  f.model.advance(1, f.host); assert.equal(f.model.movementPercentBasisPoints(), -1750);
  f.model.flushStops(f.host); f.model.flushStops(f.host); assert.equal(f.model.movementPercentBasisPoints(), 0);
  assert.equal(f.calls.length, 2);
});
test('invalid combine does not replace an accepted effect and owner loss retires pending contexts once', () => {
  const f = fixture(); f.model.apply(169290, 1, 'source:1', 66, f.host); const before = f.model.inspect();
  assert.throws(() => f.model.apply(142290, 1, 'source:1', 66, f.host), RangeError); assert.deepEqual(f.model.inspect(), before);
  f.model.apply(169291, 2, 'other:1', 0, f.host); f.model.requestOwnerLoss(); f.model.flushStops(f.host);
  assert.equal(f.model.movementPercentBasisPoints(), 0); assert.deepEqual(f.model.inspect().effects, []);
  assert.equal(f.calls.length, 2);
});
test('real Afterglow cast gives each slow one full birth frame, no Actor aging, and separate11002 requests', () => {
  const {game: g, player, target, pair} = gameFixture();
  assert.equal(g.castSkillFor(player, 1, target.pos), true); pair(250); pair(499);
  assert.equal(target.hp, 50000); assert.equal(g.afterglowSlows.has(target), false);
  g.updateNativeLogic(1);
  const birth = g.renderState().afterglowSlow;
  assert.equal(target.hp, 49520); assert.equal(g.moveSpeed(target), 2700);
  assert.equal(birth.auxiliaryAdds, 2); assert.deepEqual(birth.targets[0].effects.map(e => e.currentMs), [1, 1]);
  g.updateNativeActors(1); assert.deepEqual(g.renderState().afterglowSlow, birth);
  pair(66); assert.deepEqual(g.renderState().afterglowSlow.targets[0].effects.map(e => e.currentMs), [67, 67]);
  assert.equal(g.houYiUltimateDiagnostics.particleEnters, 1);
});
test('Game pause and Actor time do not age slows; expiry removes only saved deltas and leaves boots/equipment intact', () => {
  const {game: g, player, target} = gameFixture(); target.bootFlatMovementRaw = 300; target.itemMoveSpeedBasisRaw = 500;
  g.enterAfterglowSlow(player, target, 169290, 66); const state = g.afterglowSlows.get(target);
  assert.equal(g.moveSpeed(target), 3607);
  g.advanceActors(.5, 500, false); assert.equal(state.model.inspect().effects[0].currentMs, 66);
  g.paused = true; assert.equal(g.updateNativeLogic(66), false); g.paused = false;
  g.advanceActions(1, 1000, false); g.advanceActions(.934, 934, false); assert.equal(g.moveSpeed(target), 3607);
  g.advanceActions(.001, 1, false); assert.equal(g.moveSpeed(target), 4095);
  assert.equal(target.bootFlatMovementRaw, 300); assert.equal(target.itemMoveSpeedBasisRaw, 500);
  assert.equal(g.renderState().afterglowSlow.auxiliaryRemoves, 1);
});
test('suppression is sampled at positive entry while its independent11002 add/remove lifecycle continues', () => {
  const {game: g, player, target} = gameFixture(); g.enterAfterglowSlow(player, target, 169290, 0); target.immune = 1;
  g.advanceActions(.066, 66, false); assert.equal(g.moveSpeed(target), 3600);
  const state = g.afterglowSlows.get(target); assert.equal(state.model.inspect().effects[0].snapshot.suppressed, true);
  target.immune = 0; g.advanceActions(1, 1000, false); g.advanceActions(.935, 935, false);
  assert.equal(g.moveSpeed(target), 3600); const view = g.renderState().afterglowSlow;
  assert.equal(view.auxiliaryAdds, 1); assert.equal(view.auxiliaryRemoves, 1);
});
test('accepted slow survives source death, while target teardown drains its own contexts and auxiliary requests', () => {
  const {game: g, player, target} = gameFixture(); g.enterAfterglowSlow(player, target, 169291, 66);
  player.dead = true; g.advanceActions(.066, 66, false); assert.equal(g.moveSpeed(target), 3150);
  target.dead = true; g.advanceActions(.066, 66, false); assert.equal(g.afterglowSlows.has(target), false);
  assert.equal(g.renderState().afterglowSlow.auxiliaryRemoves, 1);
  target.dead = false; assert.equal(g.moveSpeed(target), 3600);
});
