import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root));
const sha = b => createHash('sha256').update(b).digest('hex');
const p = JSON.parse(read('public/reference/native-combat/set-attack-dir-defaults.json'));
test('SetAttackDir defaults bind current generator, dependencies and exact native bytes', () => {
  assert.equal(sha(read(p.generator.path)), p.generator.sha256);
  for (const [path, hash] of Object.entries(p.dependencies)) assert.equal(sha(read(path)), hash);
  for (const c of p.code) {
    const bytes = Buffer.from(c.bytesHex, 'hex');
    assert.equal(bytes.length, c.length);
    assert.equal(sha(bytes), c.sha256);
  }
  assert.equal(p.pointerJoins['0x49c4a00'], '0x28899ec');
  assert.equal(p.pointerJoins['0x4a9a520'], '0x28899e0');
  assert.equal(p.pointerJoins['0x49ff110'], '0x2889a24');
  for (const m of p.memberJoins) {
    assert.equal(Buffer.from(m.bytesHex, 'hex').toString(), m.name + '\0');
    assert.equal(sha(Buffer.from(m.bytesHex, 'hex')), m.sha256);
    assert.equal(p.schemaReceipt.selectedClass.properties.find(x => x.name === m.name).nativeFieldOffset, m.nativeOffset);
  }
});
test('original constructor clears Flash direction flag regardless of prepared memory fill', () => {
  assert.deepEqual(p.fixtures.map(x => x.initialFill), [0, 170, 255]);
  for (const f of p.fixtures) {
    assert.equal(f.templateVtable, '0x465de08');
    assert.equal(f.fields4cThrough53Hex, 'ffffffff00000000');
    assert.equal(f.attackerId, -1);
    assert.equal(f.bChangeRotateByFlash, false);
    assert.equal(f.referenceFlags, 0);
    assert.equal(f.dynamicReferenceFlagsOffset, 0x53);
  }
  assert.match(p.contract.effect, /returns at its \+51 flag gate/);
});
