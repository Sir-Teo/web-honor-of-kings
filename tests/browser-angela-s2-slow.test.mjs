import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const output = await build({entryPoints: ['src/browser-angela-s2-slow.ts'], bundle: true, write: false, platform: 'node', format: 'esm'});
const {BrowserAngelaS2Slow: Slow, ANGELA_S2_SLOW_PROFILE: P, ANGELA_S2_SLOW_SOURCE: proof, angelaS2SlowAppliedAmount: amount} = await import('data:text/javascript;base64,' + Buffer.from(output.outputFiles[0].contents).toString('base64'));
const sourceBytes = await readFile('public' + proof.url), source = JSON.parse(sourceBytes);
const sha = value => createHash('sha256').update(value).digest('hex');
function fixture(input = {rank: 1, resistance44: 0, suppressed: false}) {
  const model = new Slow('target:1'), events = []; let reads = 0;
  const host = {entryInputs: () => { reads++; return input; }, auxiliary: (phase, sourceId) => events.push({phase, sourceId})};
  return {model, input, events, host, reads: () => reads, apply: (ms = 66, id = 1) => model.apply(id, 'source:' + id, ms, host)};
}

test('S2 slow profile and original ARM64 fixtures retain their exact source inputs', async () => {
  assert.equal(sha(sourceBytes), proof.sha256);
  for (const row of [...source.dependencies, ...source.harnessInputs, source.generator]) assert.equal(sha(await readFile(row.path)), row.sha256, row.path);
  for (const range of source.code) assert.equal(sha(Buffer.from(range.bytesHex, 'hex')), range.sha256);
  assert.equal(sha(Buffer.from(source.source.rowHex, 'hex')), source.source.rowSha256);
  assert.deepEqual([P.combineId, P.durationMs, P.overlayRule, P.maxOwnLayers, P.immediateExecute, P.immediateStop], [142290, 1500, 4, 1, true, false]);
  assert.deepEqual([source.source.params[1], source.source.growth[1]], [P.baseBasisPoints, P.growthBasisPoints]);
  const roles = JSON.parse(await readFile('public/reference/native-combat/angela-s2-pool-role-gates.json', 'utf8'));
  assert.equal(roles.effectAssociations.find(row => row.id === P.combineId).rowSha256, source.source.rowSha256);
  assert.ok(source.admissionFixtures.every(row => row.admitted && row.incomingOverlay === 1));
  assert.deepEqual(source.durationPhases.map(row => row.SSFStateDispatches), [[0], [], [2]]);
  assert.deepEqual(source.completionFixtures.map(row => row.events), [[['tracks', 1499]], [['tracks', 1500]], [['tracks', 1500], ['request-stop', 0]]]);
});

test('original handler entry/leave fixtures agree including resistance, suppression and signed32 overflow', () => {
  for (const row of source.fixtures) {
    const entry = row.entry, f = fixture({rank: entry.liveRank, resistance44: entry.liveResistance44, suppressed: entry.liveSuppressed});
    f.apply(1);
    assert.equal(f.model.inspect().effects[0].savedApplied114, entry.savedApplied114);
    assert.equal(500 + f.model.movementPercentBasisPoints(), entry.percent64);
    Object.assign(f.input, {rank: row.leave.liveRank, resistance44: row.leave.liveResistance44, suppressed: row.leave.liveSuppressed});
    f.model.requestOwnerLoss(); f.model.flushStops(f.host);
    assert.equal(500 + f.model.movementPercentBasisPoints(), row.leave.percent64);
    assert.deepEqual(f.events.map(row => row.phase), [0, 2]);
    assert.equal(f.reads(), 1, 'Leave must use its retained snapshot, not current inputs');
  }
});

test('zero initialization waits and samples changed inputs only on the first positive Action entry', () => {
  const f = fixture(); f.apply(0); f.model.advance(0, f.host);
  assert.equal(f.reads(), 0); assert.equal(f.model.movementPercentBasisPoints(), 0);
  Object.assign(f.input, {rank: 3, resistance44: 3333}); f.model.advance(1, f.host);
  assert.equal(f.model.movementPercentBasisPoints(), -2800);
  f.input.resistance44 = 10000; assert.equal(f.model.inspect().effects[0].snapshot.resistance44, 3333);
});

test('exact1500 remains active and strict crossing retains the contribution until the shared stop drain', () => {
  const f = fixture(); f.apply(66); f.model.advance(1434, f.host);
  assert.equal(f.model.inspect().effects[0].currentMs, 1500);
  assert.equal(f.model.inspect().effects[0].stopRequested, false);
  f.model.advance(1, f.host); assert.equal(f.model.movementPercentBasisPoints(), -3000);
  assert.equal(f.model.inspect().effects[0].stopRequested, true);
  f.model.flushStops(f.host); assert.equal(f.model.movementPercentBasisPoints(), 0);
  f.model.flushStops(f.host); assert.deepEqual(f.events.map(row => row.phase), [0, 2]);
});

test('cross-caster rule4 refresh queues old Leave and preserves the incoming rank snapshot', () => {
  const f = fixture(); f.apply(); f.input.rank = 6; f.apply(66, 2);
  assert.equal(f.model.movementPercentBasisPoints(), -9000, 'old own contribution still exists before drain');
  f.model.flushStops(f.host); assert.equal(f.model.movementPercentBasisPoints(), -6000);
  assert.equal(f.model.inspect().effects.length, 1); assert.equal(f.model.inspect().effects[0].sourceId, 2);
  f.model.advance(1434, f.host); assert.equal(f.model.inspect().effects[0].stopRequested, false);
  f.model.advance(1, f.host); f.model.flushStops(f.host);
  assert.equal(f.model.movementPercentBasisPoints(), 0);
});

test('suppressed, wholly skipped and superseded unentered effects each dispatch exactly their own obligations', () => {
  const f = fixture({rank: 3, resistance44: 0, suppressed: true}); f.apply(1501);
  assert.equal(f.model.movementPercentBasisPoints(), 0); assert.deepEqual(f.events.map(row => row.phase), [0]);
  f.model.flushStops(f.host); assert.deepEqual(f.events.map(row => row.phase), [0, 2]);
  const pending = fixture(); pending.apply(0); pending.apply(0, 2); pending.model.flushStops(pending.host);
  assert.deepEqual(pending.events, []); pending.model.advance(66, pending.host);
  assert.deepEqual(pending.events, [{phase: 0, sourceId: 2}]);
});

test('invalid clocks and unadmitted amount inputs fail explicitly', () => {
  const f = fixture();
  for (const value of [-1, .5, Infinity, 2147483647]) assert.throws(() => f.model.advance(value, f.host));
  for (const [rank, resistance] of [[0, 0], [65536, 0], [1, -1], [1, 10001]]) assert.throws(() => amount(rank, resistance));
  f.host.auxiliary = () => f.model.advance(1, f.host);
  assert.throws(() => f.apply(), /Reentrant/);
});

test('a failing external Leave callback cannot restore the same contribution twice', () => {
  const f = fixture(); f.apply(); f.model.requestOwnerLoss();
  f.host.auxiliary = () => { throw new Error('receiver failed'); };
  assert.throws(() => f.model.flushStops(f.host), /receiver failed/);
  assert.equal(f.model.movementPercentBasisPoints(), 0);
  f.host.auxiliary = () => {}; f.model.flushStops(f.host);
  assert.equal(f.model.movementPercentBasisPoints(), 0); assert.equal(f.model.inspect().leaves, 1);
});
