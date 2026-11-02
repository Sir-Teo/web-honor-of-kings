import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

const bytes = await readFile('public/reference/native-entities/hero-reward-amount.json');
const proof = JSON.parse(bytes);
const sha = b => createHash('sha256').update(b).digest('hex');
const bundle = await build({ entryPoints: ['src/native-hero-reward-amount.ts'], bundle: true, platform: 'node', format: 'esm', write: false });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const admitted = { unmodified26afea4InputsAndObservers: true };
function decode(hex) {
  if (hex === null) return null;
  const b = Buffer.from(hex, 'hex');
  return { experience: b.readInt32LE(0xc), extraExperience: b.readInt32LE(0x10), gold: b.readUInt16LE(0x20), extraGold: b.readUInt16LE(0x22) };
}

test('hero amount helper matches 146 original getter cases with valid victim references', () => {
  assert.equal(proof.fixtures.length, 147);
  for (const f of proof.fixtures) {
    if (!f.validVictim) { assert.equal(f.result, 0); assert.deepEqual(f.levelRowCalls, []); continue; }
    assert.equal(api.nativeHeroRewardAmountPrepared(decode(f.rowHex), f.kind, f.coefficient, f.extraRewardGate, admitted), f.result,
      `level${f.level}/kind${f.kind}/state${f.state}/rate${f.coefficient}/counts${f.teamStatisticWords}`);
    assert.equal(f.originalAmountAndStateLookup, true);
    assert.equal(f.originalStateReaderAndTeamAggregation, true);
    assert.equal(f.payoutCommitted, false);
    assert.equal(f.targetCalls, 0);
  }
});

test('source group1 levels, extra branch and unsigned reward math stay distinct from final allocation', () => {
  const rows = api.NATIVE_HERO_REWARD_ROWS;
  assert.deepEqual(rows.map(r => r.experience), [48,81,111,117,122,142,165,190,217,248,281,317,355,396,440]);
  assert.deepEqual(rows.map(r => r.gold), [150,150,150,175,175,175,175,200,200,200,200,200,200,200,200]);
  assert.ok(rows.every(r => r.extraGold === 75 && r.extraExperience === 0));
  assert.equal(api.nativeHeroRewardAmountPrepared(rows[0], 1, 10000, false, admitted), 150);
  assert.equal(api.nativeHeroRewardAmountPrepared(rows[0], 1, 10000, true, admitted), 225);
  // Signed creep arithmetic would give zero here; this getter divides unsigned low32.
  assert.equal(api.nativeHeroRewardAmountPrepared(rows[0], 0, -1, false, admitted), 429496);
  const wrapped = { ...rows[0], experience: -1, extraExperience: -2147483648 };
  assert.equal(api.nativeHeroRewardAmountPrepared(wrapped, 0, 10000, true, admitted), 2147913143);
  const fallback = proof.fixtures.find(f => !f.validLevel);
  assert.deepEqual(fallback.levelRowCalls, [{ level: 1, actorId: 169 }]);
  assert.ok(proof.fixtures.some(f => f.state === -3 && f.coefficient === 17000));
  assert.ok(proof.fixtures.some(f => f.state === 19 && f.coefficient === 10000));
  for (const key of ['currentStateRows', 'currentConfig928', 'heroRecipients', 'finalPayout', 'gameChanges']) assert.equal(proof.admission[key], false);
});

test('hero reward proof retains authenticated dependency, row and original code bytes', async () => {
  assert.equal(api.NATIVE_HERO_REWARD_SOURCE.sha256, sha(bytes));
  const dependency = proof.dependencies[0];
  const xpBytes = await readFile('public' + dependency.url);
  assert.equal(sha(xpBytes), dependency.sha256);
  const xp = JSON.parse(xpBytes);
  for (const [i, row] of proof.rows.entries()) {
    assert.equal(row.rawRowHex, xp.current.selectedRows[i].rawRowHex);
    assert.equal(sha(Buffer.from(row.rawRowHex, 'hex')), row.sha256);
    assert.deepEqual(decode(row.rawRowHex), decode(xp.current.selectedRows[i].rawRowHex));
    assert.deepEqual(api.NATIVE_HERO_REWARD_ROWS[i], { level: i + 1, ...decode(row.rawRowHex) });
  }
  for (const code of proof.code) {
    const bytes = Buffer.from(code.bytesHex, 'hex');
    assert.equal(bytes.length, code.length); assert.equal(sha(bytes), code.sha256);
  }
  assert.ok(proof.relocationSlots.some(r => r.slotRva === '0x49f1960' && r.targetRva === '0x2cdf6a0'));
  assert.ok(proof.relocationSlots.some(r => r.slotRva === '0x4a7de28' && r.targetRva === '0x26afea4'));
});

test('helper rejects unresolved or out-of-range inputs and returns zero for missing rows and unknown kinds', () => {
  const row = api.NATIVE_HERO_REWARD_ROWS[0];
  assert.throws(() => api.nativeHeroRewardAmountPrepared(row, 0, 10000, false, {}));
  for (const n of [NaN, Infinity, 0.5, -2147483649, 2147483648]) {
    assert.throws(() => api.nativeHeroRewardAmountPrepared(row, 0, n, false, admitted));
    assert.throws(() => api.nativeHeroRewardAmountPrepared(row, n, 10000, false, admitted));
  }
  assert.throws(() => api.nativeHeroRewardAmountPrepared(row, 0, 10000, undefined, admitted));
  for (const bad of [-1, 65536]) assert.throws(() => api.nativeHeroRewardAmountPrepared({ ...row, gold: bad }, 1, 10000, false, admitted));
  assert.equal(api.nativeHeroRewardAmountPrepared(null, 0, 10000, true, admitted), 0);
  assert.equal(api.nativeHeroRewardAmountPrepared(row, 2, 10000, true, admitted), 0);
});
