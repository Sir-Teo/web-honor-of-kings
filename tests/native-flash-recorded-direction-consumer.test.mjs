import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(read('public/reference/native-combat/flash-recorded-direction-consumer.json'));

test('recorded direction consumer receipts and exact native bytes remain intact', () => {
  assert.equal(sha(read(proof.generator.path)), proof.generator.sha256);
  for (const [path, hash] of Object.entries(proof.dependencies)) assert.equal(sha(read(path)), hash);
  for (const region of proof.code) {
    const bytes = Buffer.from(region.bytesHex, 'hex');
    assert.equal(bytes.length, region.length);
    assert.equal(sha(bytes), region.sha256);
  }
  assert.equal(proof.pointerJoins['0x49b0bb0'], '0x4a584e8');
  assert.equal(proof.pointerJoins['0x4a584e8'], '0x4d5ca70');
  assert.equal(proof.pointerJoins['0x4adae40'], '0x2e44b4c');
});

test('original consumer validates handles, temporarily releases one counter and removes the key', () => {
  assert.equal(proof.fixtures.length, 8);
  for (const f of proof.fixtures) {
    const admitted = f.input.enabled && f.input.found && f.input.actorValid && f.input.contextValid;
    const request = f.calls.filter(c => c.kind === 'directionRequest');
    assert.equal(request.length, Number(admitted));
    assert.equal(f.finalCounter5, f.input.counter5);
    if (admitted) {
      assert.deepEqual(request[0].vector, f.input.vector);
      assert.equal(request[0].counter5, f.input.counter5 - 1);
      assert.equal(request[0].w2, 1);
      assert.equal(request[0].w3, 0);
      assert.equal(f.calls.at(-1).kind, 'remove');
    } else assert.equal(f.calls.some(c => c.kind === 'remove'), false);
  }
});

test('S3 initial SetAttackDir and ongoing RotateActor are separate authored windows', () => {
  const [initial, ongoing] = proof.sourceTracks;
  assert.equal(initial.index, 7);
  assert.equal(initial.events[0].startMs, 0);
  assert.equal(initial.events[0].durationMs, 150);
  assert.equal(ongoing.index, 8);
  assert.equal(ongoing.events[0].startMs, 300);
  assert.equal(ongoing.events[0].durationMs, 3000);
  assert.match(proof.contract.flag, /not admitted/);
  assert.match(proof.contract.ongoing, /no direct recorded-key read/);
});
