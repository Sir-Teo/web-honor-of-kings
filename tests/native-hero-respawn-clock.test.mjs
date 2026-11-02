import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const proof = JSON.parse(await readFile('public/reference/native-entities/hero-respawn-clock.json'));
const sha = b => createHash('sha256').update(b).digest('hex');
const bundle = await build({ entryPoints: ['src/native-hero-respawn.ts'], bundle: true, platform: 'node', format: 'esm', write: false });
const { nativeOrdinaryHeroRespawnCountdownMs: advance } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

test('ordinary respawn subtraction matches original countdown instructions including exact zero, negative overshoot and signed32 wrap', () => {
  for (const f of proof.fixtures) {
    assert.ok(f.originalStage && f.finalReviveEndpointPrepared);
    if (f.rawState50 === 1 && f.blocker2E8 === 0 && !f.conditional52F && !f.disabled530) {
      assert.equal(advance(f.remainingMs, f.deltaMs), f.nextRemainingMs);
      assert.equal(f.virtual180Requests.length, f.nextRemainingMs <= 0 ? 1 : 0);
    }
  }
  assert.equal(advance(66, 66), 0); assert.equal(advance(65, 66), -1);
  assert.equal(advance(0, 66), -66); assert.equal(advance(-18, 66), -84);
  assert.equal(advance(-2147483648, 1), 2147483647);
});

test('retained original stage distinguishes counter blocking from revive-request blocking', () => {
  assert.equal(proof.fixtures.length, 24);
  for (const f of proof.fixtures) {
    const ticking = f.rawState50 === 1 && f.blocker2E8 <= 0;
    if (!ticking) assert.equal(f.nextRemainingMs, f.remainingMs);
    const request = ticking && f.nextRemainingMs <= 0 && (!f.conditional52F || f.predicate3D5) && !f.disabled530;
    assert.deepEqual(f.virtual180Requests, request ? [{ argument: 1, remainingMs: f.nextRemainingMs }] : []);
  }
  assert.ok(proof.fixtures.some(f => f.nextRemainingMs < 0 && f.disabled530 && !f.virtual180Requests.length));
});

test('clock code, relocation identities and duration dependency remain authenticated', async () => {
  for (const dep of proof.dependencies) assert.equal(sha(await readFile('public' + dep.url)), dep.sha256);
  for (const code of proof.code) {
    const b = Buffer.from(code.bytesHex, 'hex'); assert.equal(b.length, code.length); assert.equal(sha(b), code.sha256);
  }
  for (const [slot,target] of [['0x48af890','0x35a47a8'],['0x4b2ba08','0x35a44dc'],['0x4b2a0f0','0x3586494']]) {
    assert.ok(proof.relocationSlots.some(r => r.slotRva === slot && r.targetRva === target));
  }
  for (const bad of [NaN, Infinity, .5, -2147483649, 2147483648]) {
    assert.throws(() => advance(bad, 66), RangeError); assert.throws(() => advance(8100, bad), RangeError);
  }
});
