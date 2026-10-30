import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read = p => fs.readFileSync(new URL(p, import.meta.url));
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const p = JSON.parse(read('../public/reference/native-combat/age-track-order.json'));
test('exact original S1E1 source admits ordinary authored relative order', () => {
  assert.equal(p.source.programKey, '820bcbe4705acd79');
  assert.equal(p.source.sourceSha256, 'abba5e70049de1c0efd35aacc77e72e35935413b3ef76086447bedd654125cab');
  assert.deepEqual(p.source.selectedTracks.map(t => t.index), [5,7,8]);
  assert.deepEqual(p.source.selectedTracks.map(t => t.events[0].properties.find(x => x.name === 'SkillFuncType').value), [1,28,29]);
  for (const t of p.source.selectedTracks) {
    assert.equal(t.kind, 0); assert.equal(t.enabled, true); assert.deepEqual(t.conditions, []);
    assert.equal(t.events.length, 1); assert.equal(t.events[0].startMs, 0);
  }
});
test('template and runtime append consumers preserve prefix order into forward Action traversal', () => {
  for (const [a,v] of Object.entries({'0x4a96188':'0x283d304','0x4a960c0':'0x283bff8','0x4a962b0':'0x283e120','0x4ad03d0':'0x2d27144','0x4ab5f78':'0x2b03010','0x4a96320':'0x283e688'})) assert.equal(p.slots[a],v);
  const asm = [...p.code,...p.runtimeCode].flatMap(c => c.assembly).join('\n');
  assert.match(asm,/283c18c: add x19, x8, x9, lsl #3/);
  assert.match(asm,/2d26be8: add x21, x21, #8/);
  assert.match(asm,/2d27178: add x0, x21, #0x190/);
  assert.match(asm,/2b031f4: madd x19, x9, x12, x8/);
  assert.match(asm,/2d26f40: add x24, x24, #0x18/);
  assert.equal(p.conclusion.ordinaryAuthoredRelativeOrderPreserved,true);
  assert.ok(p.limits.some(s => s.includes('immediate child actions')));
});
test('proof remains bound to source graph and passive captured bytes', () => {
  assert.equal(hash(read('../public/reference/native-combat/skill-damage-types.json')),p.source.graphSha256);
  for (const c of Object.values(p.captures)) {
    assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
    assert.equal(Buffer.from(c.bytesHex,'hex').length,c.receipt.length);
    assert.equal(c.receipt.pid,3236);
  }
  for (const c of [...p.code,...p.runtimeCode]) assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
