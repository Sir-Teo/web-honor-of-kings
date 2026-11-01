import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = p => readFileSync(new URL(`../${p}`, import.meta.url));
const sha = b => createHash('sha256').update(b).digest('hex');
const p = JSON.parse(read('public/reference/native-combat/angela-s3-rotation.json'));
test('rotation successor pins exact native bodies, source dependencies and generator', () => {
  assert.equal(sha(read(p.generator.path)), p.generator.sha256);
  for (const [path, hash] of Object.entries(p.dependencies)) assert.equal(sha(read(path)), hash);
  for (const c of p.code) {
    const b = Buffer.from(c.bytesHex, 'hex');
    assert.equal(b.length, c.length);
    assert.equal(sha(b), c.sha256);
  }
  for (const [slot, target] of Object.entries({ '0x4adb0a8': '0x2e4b8e0', '0x4adb0c8': '0x2e4c19c', '0x4adb0d8': '0x2e4c720', '0x4b43068': '0x379f584', '0x4bf0348': '0x4335124', '0x4bf0338': '0x433505c' })) assert.equal(p.pointerJoins[slot], target);
});
test('whole original Update and bounded-turn observations preserve provider and clock boundaries', () => {
  assert.equal(p.fixtures.length, 29);
  const apply = f => f.trace.filter(t => t.kind === 'apply');
  const turn = f => f.trace.find(t => t.kind === 'rotate');
  for (const f of p.fixtures) {
    const i = f.input;
    assert.equal(f.lastTime, i.actorValid ? i.now : i.previous);
    assert.ok(apply(f).length <= 1);
    if (!i.actorValid || !i.command || i.current.every((x, n) => x === i.desired[n])) assert.equal(apply(f).length, 0);
    if (turn(f)) assert.deepEqual(turn(f).angle, [f.speed * (i.now - i.previous) * i.preparedConversion[0] || 0, i.preparedConversion[1] * 1000]);
  }
  const first = p.fixtures.find(f => f.input.now === 300 && f.input.desired[0] === 1000);
  const next = p.fixtures.find(f => f.input.previous === 300);
  assert.deepEqual(turn(first).angle, [13500, 180000]);
  assert.deepEqual(turn(next).angle, [2970, 180000]);
  assert.equal(p.fixtures.find(f => f.input.desired[0] === -1000).speed, -45);
  assert.equal(p.fixtures.find(f => f.input.desired[2] === -1000).speed, 45);
  const snap = p.fixtures.find(f => f.input.preparedRemainingAngle[1] === 1000);
  assert.equal(snap.reached, true);
  assert.equal(snap.rotating, false);
  assert.deepEqual(apply(snap)[0].vector, snap.input.desired);
  const missing = p.fixtures.find(f => !f.input.command);
  assert.deepEqual(missing.storedDesired, missing.input.current);
});
test('selected R movement forbid does not add the separate rotation contribution', () => {
  const f = p.selectedForbid;
  const b = Buffer.from(f.originalConstructorBytesHex, 'hex');
  assert.equal(b[0xa4], 0);
  assert.equal(b[0xc8], 0);
  const props = f.track.events[0].properties;
  assert.equal(props.find(p => p.name === 'forbidMove').value, true);
  assert.equal(props.some(p => p.name === 'forbidMoveRotate'), false);
  assert.equal(f.track.index, 9);
});
test('whole original command selector distinguishes queued priority and the optional current-command gate', () => {
  assert.equal(p.commandFixtures.length, 16);
  for (const f of p.commandFixtures) {
    const expected = f.queued ? 'queued' : f.current && (!f.selectorFlag || f.controller328 === 0) ? 'current' : 'missing';
    assert.equal(f.selection, expected);
  }
  assert.equal(p.commandFixtures.find(f => !f.queued && f.current && !f.selectorFlag && f.controller328 === 1).selection, 'current');
  assert.equal(p.commandFixtures.find(f => !f.queued && f.current && f.selectorFlag && f.controller328 === 1).selection, 'missing');
});
