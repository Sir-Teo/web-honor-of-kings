import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {optionalReferenceInputAvailable as existsSync} from './helpers/optional-reference-input.mjs';
import {createHash} from 'node:crypto';
import {isAbsolute} from 'node:path';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = JSON.parse(readFileSync('public/reference/native-combat/recall-timing.json'));
const mode = JSON.parse(readFileSync('public/reference/native-combat/structure-counter-mode.json'));
const policy = JSON.parse(readFileSync('public/reference/native-camera/level-table-policy.json'));
function receipt(r) {
  if (!isAbsolute(r.path) || existsSync(r.path)) assert.equal(sha(readFileSync(r.path)), r.sha256, r.path);
}

test('Recall timing has current generator, dependencies and portable native code receipts', () => {
  receipt(proof.generator);
  receipt(proof.nativeSource);
  for (const r of proof.dependencies) receipt(r);
  assert.match(proof.nativeSource.sha256, /^[a-f0-9]{64}$/);
  for (const code of Object.values(proof.code)) {
    const bytes = Buffer.from(code.bytesHex, 'hex');
    assert.equal(bytes.length, code.bytes);
    assert.equal(sha(bytes), code.sha256);
    assert.ok(code.disassembly.length > 0);
    assert.equal(parseInt(code.disassembly[0].split(':')[0], 16), Number(code.rva));
  }
});

test('35 original callback fixtures preserve literal and runtime-subtype distinctions', () => {
  assert.equal(proof.predicate.cases.length, 35);
  const keys = new Set();
  for (const c of proof.predicate.cases) {
    keys.add(`${c.literal}:${c.runtimeSubtype}`);
    const expected = c.literal === 1 && c.runtimeSubtype === 29
      || c.literal === 2 && c.runtimeSubtype === 21
      || c.literal === 3 && c.runtimeSubtype === 31;
    assert.equal(c.predicate, expected);
    assert.equal(Boolean(Number(c.result) & 1), expected);
  }
  assert.equal(keys.size, 35);
  assert.ok(proof.code.checkMapPredicate.disassembly.includes('2aa49b8: cmp w20, #0x1d'));
  assert.ok(proof.code.sourceSubtypeCopy.disassembly.includes('36a642c: ldr w8, [x22, #0x130]'));
  assert.ok(proof.code.sourceSubtypeCopy.disassembly.includes('36a6430: str w8, [x20, #0x148]'));
});

test('all68 portable source rows bind kind1 table4 common+130 to false Recall speed predicate', () => {
  assert.equal(mode.capture.staticTable.tableId, 4);
  assert.equal(mode.capture.staticTable.fullResidentEquality, true);
  const jump = Buffer.from(mode.capture.selectorJump.hex, 'hex');
  assert.equal(0x36a7e18 + jump[0] * 4, 0x36a7e18);
  assert.match(mode.sourceContract.kind1, /49b1658.*4b2ffd8.*table4/);
  assert.equal(proof.sourceTable.sha256, mode.capture.staticTable.sourceSha256);
  assert.equal(proof.sourceTable.sha256, policy.namedTables['4'].sourceSha256);
  const common = policy.fieldOffsetProof.find(t => t.type === 'ResDT_LevelCommonInfo');
  assert.deepEqual(proof.sourceField, common.fields.find(f => f.rawOffset === 0x130));
  assert.equal(proof.sourceField.name, 'dwFinDramaID');
  assert.equal(proof.configuredMaps.length, 68);
  assert.equal(proof.sourceTable.recordCount, 68);
  const ids = new Set();
  for (const row of proof.configuredMaps) {
    ids.add(row.mapId);
    const bytes = Buffer.from(row.rowBytesHex, 'hex');
    assert.equal(bytes.length, proof.sourceTable.recordSize);
    assert.equal(sha(bytes), row.rowSha256);
    assert.equal(bytes.readUInt32LE(0), row.mapId);
    assert.equal(row.sourceByteOffset, 152 + row.sourceRow * 1048);
    assert.equal(row.sourceCommonOffset, 8);
    assert.equal(row.sourceFieldOffset, 0x130);
    assert.equal(bytes.readUInt32LE(8 + 0x130), row.sourceValue);
    assert.equal(row.sourceValue, 0);
    assert.equal(row.nativePredicate, false);
    assert.equal(proof.predicate.cases.find(c => c.literal === 1 && c.runtimeSubtype === row.sourceValue).predicate, false);
  }
  assert.equal(ids.size, 68);
  assert.deepEqual(proof.preparedMap20011, proof.configuredMaps.find(r => r.mapId === 20011));
  for (const row of policy.matchingMapRows) assert.ok(ids.has(row.mapId));
  assert.equal(proof.speed.conditionalBranchSelectionForMap20011, false);
  assert.match(proof.limits.join(' '), /does not assert an observed active ordinary PvP instance/);
  assert.match(proof.authority, /no live process access or native slot observation/);
});

test('speed reciprocal and progress notification receipts retain their action-time scope', () => {
  assert.deepEqual(proof.speed.enterPair, [11667, 10000]);
  assert.deepEqual(proof.speed.leavePair, [10000, 11667]);
  assert.equal(proof.source.channelRawMs, 7000);
  assert.equal(proof.source.track2Condition, 'track1 true');
  assert.match(proof.speed.preparedKind1Clock, /7000 action milliseconds/);
  assert.match(proof.progressBar.enter, /operation1/);
  assert.match(proof.progressBar.process, /operation3/);
  assert.match(proof.progressBar.leave, /operation2/);
  assert.match(proof.progressBar.label, /concrete UI rendering unresolved/);
});
