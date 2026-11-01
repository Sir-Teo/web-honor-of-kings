import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const sha = b => createHash('sha256').update(b).digest('hex');
const p = JSON.parse(read('public/reference/native-combat/superarmor-control.json'));
const bundle = await build({ stdin: { contents: "export * from './src/native-superarmor-control';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const input = f => ({
  candidateContextValid: f.input.invalid !== 'contextGeneration',
  useContextValid: f.input.invalid !== 'useGeneration',
  rowPresent: f.input.invalid !== 'rowNull',
  holderValid: !['holderGeneration', 'holderMissing'].includes(f.input.invalid),
  kind3Count: f.input.kind3Count,
  effectType: f.input.effectType,
  ignoreImmuneMask: f.input.ignoreMask,
  sourceExemptionApplies: f.input.casterExempt && f.input.invalid !== 'sourceGeneration',
  otherImmunityPoliciesNeutral: true,
});
test('SuperArmor successor source, helper and exact native bindings are pinned', () => {
  assert.equal(sha(read(p.generator.path)), p.generator.sha256);
  for (const [path, hash] of Object.entries({ ...p.dependencies, ...p.helpers })) assert.equal(sha(read(path)), hash);
  for (const c of p.code) {
    const b = Buffer.from(c.bytesHex, 'hex');
    assert.equal(b.length, c.length);
    assert.equal(sha(b), c.sha256);
  }
  assert.equal(p.pointerJoins['0x4add0f0'], '0x2e8ec7c');
  assert.equal(p.pointerJoins['0x4a464e8'], '0x2281154');
  assert.equal(p.pointerJoins['0x4b2b050'], '0x3597f9c');
  assert.equal(p.pointerJoins['0x4b37df8'], '0x36ab640');
  assert.equal(api.NATIVE_SUPERARMOR_CONTROL_SOURCE.proofUrl, '/reference/native-combat/superarmor-control.json');
  assert.equal(api.NATIVE_SUPERARMOR_CONTROL_SOURCE.proofSha256, sha(read('public/reference/native-combat/superarmor-control.json')));
});
test('staged kind3 predicate matches all223 original control/row/provider fixtures', () => {
  const fixtures = [...p.fixtures, ...p.sourceRows.map(r => r.fixture)];
  assert.equal(fixtures.length, 223);
  for (const f of fixtures) {
    assert.deepEqual(api.nativeSuperArmorControlPrepared(input(f)), { blockedByKind3: f.immune, damageImmunityEstablished: false });
    if (f.admission) {
      assert.equal(f.admission.rejectedHere, f.immune);
      assert.equal(f.admission.reachedLaterChecks, !f.immune);
    }
  }
  assert.equal(api.nativeSuperArmorControlPrepared({ ...input(p.fixtures[0]), otherImmunityPoliciesNeutral: false }), null);
  assert.equal(api.nativeSuperArmorControlPrepared({ ...input(p.fixtures[0]), kind3Count: -1 }), null);
  const valid = input(p.fixtures[0]);
  for (const key of ['candidateContextValid', 'useContextValid', 'rowPresent', 'holderValid', 'sourceExemptionApplies', 'otherImmunityPoliciesNeutral']) {
    for (const value of [undefined, null, 0, 1, 'true', {}, []]) assert.equal(api.nativeSuperArmorControlPrepared({ ...valid, [key]: value }), null);
  }
  for (const value of [null, undefined, false, 'input', []]) assert.equal(api.nativeSuperArmorControlPrepared(value), null);
  for (const [key, values] of [['kind3Count', [-1, 0x80000000, 0.5, NaN, Infinity]], ['effectType', [-1, 256, 0.5, NaN]], ['ignoreImmuneMask', [-1, 0x100000000, 0.5, NaN]]]) {
    for (const value of values) assert.equal(api.nativeSuperArmorControlPrepared({ ...valid, [key]: value }), null);
  }
});
test('selected raw control and hurt rows retain numeric classification and exemption masks', () => {
  for (const r of p.sourceRows) {
    const b = Buffer.from(r.bytesHex, 'hex');
    assert.equal(sha(b), r.sha256);
    assert.equal(b.readUInt32LE(), r.cfgId);
    assert.equal(b[0x74], r.effectType);
    assert.equal(b[0x75], r.effectSubType);
    assert.equal(b[0x76], r.controlType);
    assert.equal(b.readUInt32LE(0x410), r.ignoreImmune);
  }
  const byId = new Map(p.sourceRows.map(r => [r.cfgId, r]));
  for (const id of [142290, 142291, 166190, 166390, 169290, 169291, 169390]) assert.equal(byId.get(id).fixture.immune, true);
  for (const id of [142200, 142300, 142310, 169200]) assert.equal(byId.get(id).fixture.immune, false);
  const control = p.metadata.enums.find(e => e.name === 'ResSkillCombineEffectType');
  assert.equal(control.fields.find(f => f.name === 'SKILL_COMBINE_TYPE_CONTROL').value, 2);
  for (const e of p.metadata.enums) for (const f of e.fields) {
    assert.equal(f.compressedByte & 1, 0);
    assert.equal(f.compressedByte >>> 1, f.value);
  }
});
