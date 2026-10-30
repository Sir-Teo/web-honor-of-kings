import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read = p => fs.readFileSync(new URL(p, import.meta.url));
const proof = JSON.parse(read('../public/reference/native-combat/angela-s1-bullet-stop.json'));
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
test('five original barrage children condition both hit-track shutdowns on the hero-oriented track', () => {
  assert.equal(proof.source.children.length, 5);
  for (const child of proof.source.children) {
    const hero = child.heroOrientedHitTrack.index, nonhero = child.nonHeroHitTrack.index;
    assert.notEqual(hero, nonhero);
    for (const target of [hero, nonhero, 0]) {
      assert.ok(child.conditionalStops.some(t => t.conditions.length === 1 && t.conditions[0].id === hero && t.conditions[0].value === true && t.events[0].properties.some(p => p.name === 'trackId' && p.value === target)));
    }
    assert.ok(child.conditionalStops.every(t => t.conditions.every(c => c.id !== nonhero)));
    for (const t of [child.heroOrientedHitTrack, child.nonHeroHitTrack]) assert.ok(t.events[0].properties.every(p => p.propertyIndex !== 80));
  }
});
test('source graph and passive byte receipts stay bound to retained evidence', () => {
  assert.equal(proof.source.sha256, hash(read('../public/reference/native-combat/skill-damage-types.json')));
  for (const capture of Object.values(proof.captures)) {
    assert.equal(hash(Buffer.from(capture.bytesHex, 'hex')), capture.receipt.sha256);
    assert.equal(Buffer.from(capture.bytesHex, 'hex').length, capture.receipt.length);
    assert.equal(capture.receipt.pid, 3236);
  }
  for (const code of [...proof.code, ...proof.runtimeCode]) assert.equal(hash(Buffer.from(code.bytesHex, 'hex')), code.sha256);
});
test('actual consumer slots close hit result, condition execution and track shutdown', () => {
  for (const [slot, target] of Object.entries({'0x4ae4fe8':'0x2f49800','0x4ab5260':'0x2af33cc','0x4ad04c0':'0x2d28134','0x4ad04b0':'0x2d280d0','0x4acfe60':'0x2d202ec','0x4acfe40':'0x2d1ffe0','0x4acfe50':'0x2d20180','0x4aad2b0':'0x2a4039c'})) assert.equal(proof.slots[slot], target);
  const asm = proof.runtimeCode.flatMap(c => c.assembly).join('\n');
  assert.match(asm, /2d26fe8: ldr x8, \[x8, #0xe60\]/);
  assert.match(asm, /2d27028: tbnz w22, #0, #0x2d270a0/);
  assert.match(asm, /2d270ac: ldr x8, \[x8, #0xe40\]/);
  assert.match(asm, /2d1f4d0: ldr x8, \[x8, #0xb0\]/);
  assert.equal(proof.conclusion.stopBothHitTracksWhenHeroOrientedTrackAcceptsHit, true);
  assert.ok(proof.limits.some(s => s.includes('same tick')));
});
