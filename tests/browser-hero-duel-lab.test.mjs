import test from 'node:test';
import assert from 'node:assert/strict';
import { compileSimulation } from '../scripts/simulation.mjs';
const { SimulationSession, validateReplay, SimulationTimeline, replaySimulation } = await compileSimulation(
  "export{SimulationSession,validateReplay}from'../tools/interaction/simulation-session';export{SimulationTimeline,replaySimulation}from'../tools/interaction/simulation-runner';");
const config = (hero = 'arthur', rank = 1) => ({ scenario: 'hero-duel', hero, rank, seed: 42, spinTarget: 'hero' });
const create = (hero, rank) => new SimulationSession(config(hero, rank));
const options = () => ({ signal: new AbortController().signal, now: () => 0, yieldControl: async () => {} });

test('all three duel heroes kill through real attacks, earn current practice rewards and keep target respawn active', () => {
  for (const hero of ['arthur', 'angela', 'hou-yi']) {
    const s = create(hero), before = s.report().duel;
    assert.equal(s.game.sceneState().units.length, 2);
    assert.equal(before.player.health, before.player.maximumHealth);
    assert.ok(before.target.maximumHealth > 3000);
    s.command('duel-low-health'); s.command('duel-attack');
    assert.equal(s.report().duel.target.health, 1);
    assert.equal(s.report().duel.target.dead, false);
    s.advance(20);
    const killed = s.report().duel;
    assert.equal(killed.target.dead, true, hero);
    assert.equal(killed.player.kills, 1); assert.equal(killed.target.deaths, 1);
    assert.equal(killed.player.gold - before.player.gold, 200);
    assert.equal(killed.player.xp, 130);
    assert.ok(killed.target.respawnSeconds > 0);
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched, true);
    s.advance(120);
    assert.equal(s.report().duel.target.dead, false);
    assert.equal(s.report().duel.target.health, s.report().duel.target.maximumHealth);
    assert.deepEqual(s.duel.target.pos, s.duel.target.spawn);
    s.command('duel-low-health'); s.command('duel-attack'); s.advance(20);
    assert.equal(s.report().duel.player.kills, 2);
    assert.equal(s.report().duel.player.level, 2);
    assert.equal(s.report().duel.player.xp, 100);
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched, true);
  }
});

test('all nine duel skills use learned ranks and real acceptance, damage, mana and cooldown paths', () => {
  for (const hero of ['arthur', 'angela', 'hou-yi']) {
    for (const [index, kind] of ['duel-s1', 'duel-s2', 'duel-r'].entries()) {
      const s = create(hero, 6), before = s.report().duel;
      assert.deepEqual(before.player.skillRanks, [6, 6, 3]);
      s.command(kind); assert.deepEqual(s.report().duel.lastSkillResults, []);
      s.advance(20); const after = s.report().duel;
      assert.deepEqual(after.lastSkillResults, [{ index, accepted: true }], hero + kind);
      if (index !== 0) assert.ok(after.target.health < before.target.health, hero + kind);
      if (hero !== 'arthur') assert.ok(after.player.mana < before.player.mana, hero + kind);
      if (hero !== 'angela' || index !== 2) assert.ok(after.player.cooldowns[index] > 0);
      assert.equal(SimulationSession.fromReplay(s.toReplay()).matched, true, hero + kind);
    }
  }
});

test('same-frame duel commands preserve the charged-versus-normal Arthur attack distinction', () => {
  for (const [commands, selected] of [[['duel-s1', 'duel-attack'], 16603], [['duel-attack', 'duel-s1'], 16600]]) {
    const s = create(); commands.forEach(c => s.command(c));
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched, true, 'pending endpoint commands');
    s.advance(1);
    assert.equal(s.game.sceneState().player.basicAnimation.skillId, selected);
    assert.deepEqual(s.report().duel.lastBatch.map(c => c.kind), commands.map(c => c === 'duel-s1' ? 'skill' : 'attack'));
    assert.equal(SimulationSession.fromReplay(s.toReplay()).matched, true);
  }
});

test('duel aim is captured before target relocation and async rewind retains or branches command history', async () => {
  const s = create('angela'); s.command('duel-s2');
  const captured = { ...s.report().duel.pending[0].target };
  s.command('duel-target-side');
  assert.notDeepEqual(s.duel.target.pos, captured);
  s.advance(20);
  assert.deepEqual(s.report().duel.lastBatch[0].target, captured);
  assert.equal(s.report().duel.target.health, s.report().duel.target.maximumHealth, 'target left the captured spell location');
  const replay = s.toReplay(); assert.equal((await replaySimulation(replay, options())).matched, true);
  const timeline = new SimulationTimeline(s); await timeline.seek(0, options());
  assert.equal(timeline.session.report().duel.pending.length, 1);
  await timeline.seek(20, options()); assert.deepEqual(timeline.session.toReplay(), replay);
  await timeline.seek(0, options()); timeline.command('duel-target-near');
  await timeline.seek(20, options());
  assert.ok(timeline.session.report().duel.target.health < timeline.session.report().duel.target.maximumHealth);
  assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched, true);
});

test('duel input queue is bounded, queued skill gates recheck death, and opponent requests cannot survive dead actors', () => {
  const s = create('angela');
  for (let i = 0; i < 32; i++) s.command('duel-s1');
  assert.match(s.command('duel-r'), /queue full/);
  assert.equal(s.report().duel.pending.length, 32);
  s.command('duel-player-die');
  assert.match(s.command('duel-enemy-attack'), /must be alive/);
  s.advance(1);
  assert.equal(s.report().duel.pending.length, 0);
  assert.equal(s.report().duel.lastSkillResults.length, 32);
  assert.ok(s.report().duel.lastSkillResults.every(r => !r.accepted));
  assert.equal(s.report().duel.enemyAttackPending, false);
  s.advance(124);
  assert.equal(s.report().duel.player.dead, false);
  assert.equal(s.report().duel.player.health, s.report().duel.player.maximumHealth);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched, true);
});

test('duel held attacks, enemy pulses, range and utilities use ordinary live gates', () => {
  const s = create(); const hp = s.report().duel.player.health;
  s.command('duel-enemy-attack'); s.advance(20);
  assert.ok(s.report().duel.player.health < hp);
  s.command('duel-recovery'); s.advance(90);
  assert.ok(s.report().duel.player.health > hp - 200);
  s.command('duel-target-far'); const targetHp = s.report().duel.target.health;
  s.command('duel-attack'); s.advance(20); assert.equal(s.report().duel.target.health, targetHp);
  s.command('duel-target-near'); s.command('duel-hold-attack'); s.advance(60);
  assert.ok(s.report().duel.target.health < targetHp);
  s.command('duel-hold-attack'); assert.equal(s.report().duel.heldAttack, false);
  s.advance(40); const stoppedHp = s.report().duel.target.health;
  s.advance(40); assert.equal(s.report().duel.target.health, stoppedHp);
  const before = { ...s.duel.player.pos }; s.command('duel-flash'); s.advance(3);
  assert.notDeepEqual(s.duel.player.pos, before);
  s.command('duel-recall'); s.advance(110);
  assert.deepEqual(s.duel.player.pos, s.duel.player.spawn);
  assert.equal(SimulationSession.fromReplay(s.toReplay()).matched, true);
});

test('duel commands remain scoped and legacy replay/report shapes stay unchanged', () => {
  const s = create(); assert.throws(() => s.command('jungle-attack'), /does not belong/);
  const world = new SimulationSession({ ...config(), scenario: 'world' });
  assert.equal(Object.hasOwn(JSON.parse(world.fingerprint()), 'duel'), false);
  const replay = world.inputReplay(); replay.commands = [{ frame: 0, kind: 'duel-s1' }];
  assert.throws(() => validateReplay(replay), /does not belong/);
  for (const rank of [0, 7, 1.5]) assert.throws(() => new SimulationSession(config('angela', rank)), /Rank/);
});

test('duel critical purchase, real damage, sale and rewind share exact seeded replay state', async () => {
  const s=create('angela');assert.equal(Object.hasOwn(s.report().duel,'equipment'),false);
  assert.match(s.command('duel-buy-critical'),/Bought/);assert.deepEqual(s.report().duel.equipment.inventory,['1113']);
  s.command('duel-hold-attack');s.advance(180);s.command('duel-hold-attack');
  const beforeSale=s.report().duel.equipment.critical;
  assert.ok(beforeSale.rolls>=5);assert.ok(beforeSale.hits>0,'seed42 produces a critical through actual Game attacks');
  assert.equal(beforeSale.playerExtra54,800);assert.equal(SimulationSession.fromReplay(s.toReplay()).matched,true);
  s.command('duel-sell-critical');assert.deepEqual(s.report().duel.equipment.inventory,[]);
  assert.equal(s.report().duel.equipment.critical.playerExtra54,0);
  const replay=s.toReplay();assert.equal((await replaySimulation(replay,options())).matched,true);
  const timeline=new SimulationTimeline(s);await timeline.seek(0,options());await timeline.seek(180,options());
  assert.deepEqual(timeline.session.toReplay(),replay);
  await timeline.seek(0,options());timeline.command('duel-sell-critical');await timeline.seek(180,options());
  assert.equal(timeline.session.report().duel.equipment.critical.rolls,0);
  assert.equal(SimulationSession.fromReplay(timeline.session.toReplay()).matched,true);
});
