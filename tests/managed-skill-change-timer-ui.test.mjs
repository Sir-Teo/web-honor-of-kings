import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const sha = b => createHash('sha256').update(b).digest('hex');
const p = JSON.parse(read('public/reference/native-combat/managed-skill-change-timer-ui.json'));
test('managed timer UI proof pins source, fixtures, registry and exact bodies', () => {
  for (const x of [p.generator, p.fixtureHelper, p.registryDependency]) assert.equal(sha(read(x.path)), x.sha256);
  for (const c of p.code) {
    const bytes = Buffer.from(c.bytesHex, 'hex');
    assert.equal(bytes.length, c.length);
    assert.equal(sha(bytes), c.sha256);
  }
  assert.equal(p.elfRelocations['0xe9f6e18'], '0x62ead84');
  assert.equal(p.elfRelocations['0xe9f71d8'], '0x62f7510');
  assert.equal(p.elfRelocations['0xe9c8630'], '0x5a0ee04');
  assert.deepEqual(p.subscriptionSites.map(s => s.eventId), [54, 54, 54]);
  assert.deepEqual(p.subscriptionSites.map(s => s.initializedMethodInfoObserved), [true, false, false]);
  assert.equal(p.subscriptionSites[1].binding.encodedUsage.methodIndex, 224104);
  assert.equal(p.subscriptionSites[2].binding.encodedUsage.methodIndex, 223883);
  assert.equal(p.timerCallbackBinding.method0.rva, '0x62f771c');
  assert.equal(p.runtimeBindings.length, 11);
});
test('original UpdateComboEffect guards and adjusted UI times', () => {
  assert.equal(p.fixtures.update.length, 8);
  const fresh = p.fixtures.update[0];
  assert.deepEqual(fresh.calls, [{ kind: 'getButton', slot: 3 }, { kind: 'dealTimer', left: 3300, total: 3300 }, { kind: 'enable', enabled: true }]);
  assert.deepEqual(p.fixtures.update[2].calls.at(-1), { kind: 'enable', enabled: false });
  assert.deepEqual(p.fixtures.update[4].calls.find(c => c.kind === 'dealTimer'), { kind: 'dealTimer', left: -50, total: 50 });
  for (const f of p.fixtures.update.slice(5)) assert.equal(f.calls.some(c => c.kind === 'dealTimer'), false);
});
test('original UI timer restart, retention and removal are distinct from native clocks', () => {
  assert.equal(p.fixtures.dealTimer.length, 6);
  assert.deepEqual(p.fixtures.dealTimer[1].calls.map(c => c.kind), ['RemoveTimer', 'handlerConstructor', 'AddTimer']);
  assert.deepEqual(p.fixtures.dealTimer[2].after, { left: 2000, total: 3300, timerId: 8 });
  assert.deepEqual(p.fixtures.dealTimer[2].calls, []);
  assert.deepEqual(p.fixtures.dealTimer[4].after, { left: 2000, total: 3300, timerId: -1 });
  assert.equal(p.fixtures.smoothing.length, 5);
  assert.equal(p.fixtures.smoothing[0].remaining, 3234);
  assert.equal(p.fixtures.smoothing[0].calls[0].fill, 0.9800000190734863);
  assert.equal(p.fixtures.smoothing[1].remaining, 0);
  assert.equal(p.fixtures.smoothing[2].remaining, 0);
  assert.equal(p.fixtures.smoothing[3].calls[0].fill, 84);
});
