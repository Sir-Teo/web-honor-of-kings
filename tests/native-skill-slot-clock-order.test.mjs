import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const sha = b => createHash('sha256').update(b).digest('hex');
const p = JSON.parse(read('public/reference/native-combat/skill-slot-clock-order.json'));
test('slot clock order receipts, dispatch pointers and original bytes', () => {
  assert.equal(sha(read(p.generator.path)), p.generator.sha256);
  for (const [path, hash] of Object.entries(p.dependencies)) assert.equal(sha(read(path)), hash);
  for (const c of p.code) {
    const bytes = Buffer.from(c.bytesHex, 'hex');
    assert.equal(bytes.length, c.length);
    assert.equal(sha(bytes), c.sha256);
  }
  assert.equal(p.pointerJoins['0x476e5f0'], '0x2faad10');
  assert.equal(p.pointerJoins['0x4ae9db8'], '0x2faab84');
  assert.equal(p.pointerJoins['0x48bd988'], '0x3684590');
  assert.equal(p.pointerJoins['0x4b35918'], '0x36842bc');
});
test('whole original slot clocks CD before strict-negative replacement recovery', () => {
  assert.equal(p.fixtures.length, 9);
  for (const f of p.fixtures) {
    assert.deepEqual(f.dispatch, ['0x38770c4', '0x36842bc', '0x2faab84']);
    assert.deepEqual(f.calls.slice(0, 2).map(x => x.kind), ['cd-tick', 'change-tick']);
    const expires = !f.paused && f.changeRemainingBefore - f.deltaMs < 0;
    assert.equal(f.calls.some(x => x.kind === 'prepared-recovery-cd-start'), expires);
    if (expires) {
      assert.equal(f.after.remainingMs, 5000);
      assert.equal(f.after.ready, false);
      assert.equal(f.activeAfter, false);
    } else {
      assert.equal(f.activeAfter, true);
      assert.equal(f.changeRemainingAfter, f.paused ? f.changeRemainingBefore : f.changeRemainingBefore - f.deltaMs);
    }
  }
  assert.equal(p.fixtures[0].changeRemainingAfter, 3234);
  assert.equal(p.fixtures.find(f => f.deltaMs === 3300).activeAfter, true);
  assert.equal(p.fixtures.find(f => f.deltaMs === 3301).activeAfter, false);
});
