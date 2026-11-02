import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const bytes = await readFile('public/reference/native-entities/hero-respawn-duration.json');
const proof = JSON.parse(bytes), sha = b => createHash('sha256').update(b).digest('hex');
const bundle = await build({ entryPoints: ['src/native-hero-respawn.ts'], bundle: true, platform: 'node', format: 'esm', write: false });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const delay = api.sourceMap20011HeroRespawnMs;

test('prepared ordinary duration matches original hero and outer getters at every source row and level endpoint', () => {
  assert.equal(proof.fixtures.length, 280);
  for (const f of proof.fixtures) {
    const row = proof.rows[f.sourceRowIndex];
    assert.ok(f.originalHeroAndOuterGetter && f.endpointsPrepared);
    assert.deepEqual(f.lookupArguments, [[1, 1, 169], [1, 1, 169]]);
    if (!f.deadControl) assert.equal(delay(row.thresholdMs + 1), f.resultMs);
    else assert.equal(f.resultMs, Math.trunc(f.baseMilliseconds * row.deadControlRate / 10000));
  }
  assert.equal(delay(0), 8100); assert.equal(delay(0xffffffff), 60000);
});

test('strict preceding-threshold selection clamps and does not interpolate or switch at exact thresholds', () => {
  for (const row of proof.rows) {
    for (const now of [row.thresholdMs - 1, row.thresholdMs, row.thresholdMs + 1]) {
      let index = proof.rows.findIndex(r => r.thresholdMs >= now);
      index = index < 0 ? proof.rows.length - 1 : Math.max(0, index - 1);
      assert.equal(delay(now), Math.trunc(15000 * proof.rows[index].normalRate / 10000), String(now));
    }
  }
  assert.equal(delay(30001), 8100); assert.equal(delay(60000), 8100); assert.equal(delay(60001), 9750);
  for (const n of [-1, .5, NaN, Infinity, 0x100000000]) assert.throws(() => delay(n), RangeError);
});

test('retained duration evidence and generated delivery authenticate source rows, code and dependencies', async () => {
  assert.equal(api.NATIVE_HERO_RESPAWN_SOURCE.sha256, sha(bytes));
  for (const dep of proof.dependencies) assert.equal(sha(await readFile('public' + dep.url)), dep.sha256);
  assert.deepEqual(proof.sourceMode, { mapId: 20011, rowIndex: 7, sha256: proof.sourceMode.sha256,
    commonReviveTime: 0, defaultBaseMs: 15000, dynamicId: 1, currentInstalled: false });
  for (const [index, row] of proof.rows.entries()) {
    const raw = Buffer.from(row.rawHex, 'hex');
    assert.equal(sha(raw), row.sha256); assert.equal(raw.length, 76);
    assert.equal(raw.readUInt32LE(0), 1); assert.equal(raw[4], 1);
    assert.equal(raw.readUInt32LE(8), 30000 * (index + 1));
    assert.equal(raw.readInt32LE(44), row.normalRate); assert.equal(raw.readInt32LE(48), row.deadControlRate);
    assert.equal(raw.readInt32LE(52), 0); assert.equal(raw[72], 0);
  }
  for (const code of proof.code) {
    const b = Buffer.from(code.bytesHex, 'hex'); assert.equal(b.length, code.length); assert.equal(sha(b), code.sha256);
  }
  for (const [slot, target] of [['0x4b2ba58', '0x35a4814'], ['0x4b2a170', '0x3586cd0']]) {
    assert.ok(proof.relocationSlots.some(r => r.slotRva === slot && r.targetRva === target));
  }
});
