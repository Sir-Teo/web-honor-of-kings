import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const sha = b => createHash('sha256').update(b).digest('hex');
const p = JSON.parse(read('public/reference/native-combat/angela-r-context-stop.json'));
test('ordinary R stop class and source receipts remain pinned', () => {
  assert.equal(sha(read(p.generator.path)), p.generator.sha256);
  for (const [path, hash] of Object.entries(p.dependencies)) assert.equal(sha(read(path)), hash);
  for (const c of p.code) {
    const b = Buffer.from(c.bytesHex, 'hex');
    assert.equal(b.length, c.length);
    assert.equal(sha(b), c.sha256);
  }
  assert.deepEqual(p.sourceRows.map(r => r.skillId), [14230, 14231]);
  for (const r of p.sourceRows) {
    const b = Buffer.from(r.bytesHex, 'hex');
    assert.equal(sha(b), r.sha256);
    assert.equal(b[0x60], 0);
  }
  assert.equal(p.pointerJoins['0x4a01e60'], '0x2d2cc0c');
  assert.equal(p.pointerJoins['0x473c810'], '0x2d292fc');
  assert.equal(p.pointerJoins['0x4ad05c8'], '0x2d29268');
  assert.equal(p.pointerJoins['0x4ad0370'], '0x2d26068');
});
test('incoming old-slot reasons are separate from ActionStop forced and reason arguments', () => {
  assert.equal(p.fixtures.length, 7);
  for (const f of p.fixtures.slice(0, 3)) {
    assert.deepEqual(f.calls.map(c => c.kind), ['admitted-abort-predicate', 'native-SkillStop-entry', 'native-ActionStop-entry', 'queue-append-endpoint', 'native-ChangeUnit-abort-guard', 'recovery-endpoint']);
    assert.deepEqual(f.calls[2], { kind: 'native-ActionStop-entry', forced: 0, reason: 0 });
    assert.equal(f.calls[4].incomingReason, f.input.reason);
    assert.equal(f.calls[5].skillActionHandle, 0);
    assert.equal(f.after.skillActionGeneration, 0);
    assert.equal(f.after.queued, true);
    assert.equal(f.after.stopOnlyFlag, true);
  }
  assert.equal(p.fixtures[3].after.result, 0);
  assert.equal(p.fixtures[3].calls.length, 1);
  assert.equal(p.fixtures[4].after.result, 1);
  assert.deepEqual(p.fixtures[4].calls, []);
  assert.equal(p.fixtures[4].after.activeUnit, true);
});
test('immediate Action state and already queued state remain separate admissions', () => {
  const immediate = p.fixtures[5];
  assert.equal(immediate.calls.some(c => c.kind === 'queue-append-endpoint'), false);
  assert.ok(immediate.calls.findIndex(c => c.kind === 'immediate-stop-functor-endpoint') < immediate.calls.findIndex(c => c.kind === 'recovery-endpoint'));
  assert.equal(p.fixtures[6].calls.some(c => c.kind === 'queue-append-endpoint'), false);
  assert.equal(p.fixtures[6].after.queued, true);
});
