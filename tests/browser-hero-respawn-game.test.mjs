import test from 'node:test';
import assert from 'node:assert/strict';
import { compileSimulation } from '../scripts/simulation.mjs';
const { Game, SimulationSession } = await compileSimulation("export{Game}from'./game';export{SimulationSession}from'../tools/interaction/simulation-session';");
function fixture(hero='angela') {
  const g = new Game(hero), p = g.player, t = g.units.find(u => u.kind === 'hero' && u.team !== p.team);
  g.units = [p, t]; g.updatePlayer = () => {}; g.updateBot = () => {};
  g.waveScheduler = { update: () => [], nextBatchSeconds: Infinity };
  return { g, p, t };
}

test('Game samples match time at death for either team and ignores hero level with source-zero level contribution', () => {
  for (const hero of ['arthur', 'angela', 'hou-yi']) for (const level of [1, 15]) {
    for (const [now, seconds] of [[0, 8.1], [60000, 8.1], [60001, 9.75], [2100001, 60]]) {
      const { g, p, t } = fixture(hero); g.logicalElapsedMs = now; p.level = t.level = level;
      g.killUnit(p, t); assert.equal(t.respawn, seconds, `${hero}/${level}/${now}`);
      g.killUnit(t, p); assert.equal(p.respawn, seconds);
    }
  }
});

test('ordinary source countdown freezes during pause, survives changing dynamic rows, and restores the hero at spawn', () => {
  const { g, p, t } = fixture(); g.killUnit(t, p);
  g.setPaused(true); g.updateNativeLogic(1000); g.updateNativeActors(1000);
  assert.equal(p.respawn, 8.1); assert.equal(g.logicalElapsedMs, 0);
  g.setPaused(false); g.logicalElapsedMs = 1000000;
  for (let i = 0; i < 122; i++) { g.updateNativeLogic(66); g.updateNativeActors(66); }
  assert.equal(p.dead, true); assert.equal(p.respawn, .048);
  g.updateNativeLogic(66); g.updateNativeActors(66);
  assert.equal(p.dead, false); assert.deepEqual(p.pos, p.spawn); assert.equal(p.hp, p.maxHp);
  assert.equal(p.mana, p.maxMana); assert.equal(p.stun, 0); assert.equal(p.nativeElevation, 0);
  assert.equal(p.respawn, -.018, 'source countdown retains integer-ms overshoot');
});

test('each admitted Actor pass publishes exact integer milliseconds with no render or Action-only countdown', () => {
  const { g, p, t } = fixture(); g.killUnit(t, p);
  for (let i = 0; i < 10; i++) { g.observeRenderDelta(.1); g.advanceActions(.066, 66, true); }
  assert.equal(p.respawn, 8.1);
  for (let frame = 1; frame <= 123; frame++) {
    g.updateNativeLogic(66); g.updateNativeActors(66);
    assert.equal(p.respawn, (8100 - frame * 66) / 1000, 'frame' + frame);
  }
  assert.equal(p.dead, false);
});

test('public fixture countdowns round to milliseconds, preserve Infinity and revive at exact zero', () => {
  for (const [start, next, dead] of [[.066, 0, false], [.0664, 0, false], [.0666, .001, true], [Infinity, Infinity, true]]) {
    const { g, p, t } = fixture(); g.killUnit(t, p); p.respawn = start;
    g.updateNativeLogic(66); g.updateNativeActors(66);
    assert.equal(p.respawn, next); assert.equal(p.dead, dead);
  }
});

test('duel prepared death stays dead for122 ticks, revives on123 and exports a reproducible replay for every hero', () => {
  for (const hero of ['arthur', 'angela', 'hou-yi']) {
    const s = new SimulationSession({ scenario: 'hero-duel', hero, rank: 1, seed: 42, spinTarget: 'hero' });
    s.command('duel-player-die'); assert.equal(s.report().duel.player.respawnSeconds, 8.1);
    s.advance(122); assert.equal(s.report().duel.player.dead, true);
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched, true);
    s.advance(1); assert.equal(s.report().duel.player.dead, false);
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched, true);
  }
});
