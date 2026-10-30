import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = path => readFileSync(new URL(`../${path}`, import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const p = JSON.parse(read('public/reference/native-projectiles/dimension-hero-admission.json'));

test('named table ID and record size are not the C++ filename length/capacity', () => {
  const h = Buffer.from(p.namedTable.wrapperHeaderHex, 'hex');
  assert.equal(h.readUInt32LE(8), 53);
  assert.equal(h.readUInt32LE(12), 216);
  assert.equal(h.readUInt32LE(0x20), 863);
  assert.equal(Number(h.readBigUInt64LE(0x18)), 112);
  assert.equal(p.namedTable.loader.type, 'ResDimensionHeroCfgDatabin');
  const loader = Buffer.from(p.namedTable.loader.bytesHex, 'hex');
  assert.equal(hash(loader), p.namedTable.loader.sha256);
  // Actual MOVZ arguments in the retained named managed loader.
  assert.equal((loader.readUInt32LE(24) >>> 5) & 0xffff, 863);
  assert.equal((loader.readUInt32LE(56) >>> 5) & 0xffff, 112);
  assert.equal(p.namedTable.loader.runtimeEqualsOriginalLibrary, true);
});

test('all ten indexed native rows match the retained original buffer and dwHeroID field', () => {
  const raw = Buffer.from(p.namedTable.rawSourceHex, 'hex');
  assert.equal(hash(raw), '0c1af19a4174e73b32b8d3c2106685f60446c46d39e7e777a82d08fa75cd96ce');
  assert.equal(hash(raw), p.namedTable.sourceSha256);
  assert.equal(p.namedTable.residentEqualsRetainedSource, true);
  assert.equal(raw.readUInt32LE(20), 112);
  assert.equal(raw.readUInt32LE(24), 10);
  assert.equal(raw.readUInt32LE(144), 1272);
  const fields = p.namedTable.schema.fields;
  const hero = fields.find(f => f.name === 'dwHeroID');
  const registered = Buffer.from(p.namedTable.schema.registeredOffsetsHex, 'hex');
  assert.equal(hero.registeredManagedOffset, 12);
  assert.equal(registered.readInt32LE(4), 12);
  assert.equal(hero.rawRowOffset, 4);
  assert.equal(p.rows.length, 10);
  const entries = Buffer.from(p.namedTable.indexedEntriesHex, 'hex');
  const base = BigInt(p.namedTable.residentAddress);
  for (const [i, row] of p.rows.entries()) {
    const data = raw.subarray(152 + i * 112, 152 + (i + 1) * 112);
    assert.equal(row.dwID, data.readUInt32LE(0));
    assert.equal(row.dwHeroID, data.readUInt32LE(4));
    assert.equal(row.rowSha256, hash(data));
    assert.equal(entries.readUInt32LE(i * 16), row.dwID);
    assert.equal(entries.readBigUInt64LE(i * 16 + 8), base + BigInt(row.sourceByteOffset));
  }
  assert.deepEqual(p.rows.map(r => r.dwHeroID), [581,581,582,582,584,584,585,585,583,583]);
  // A mistaken row+0 membership test would accept2 and miss581.
  assert.equal(p.specialBranchFixtures.find(f => f.contextId === 2).tablePredicate, false);
  assert.equal(p.specialBranchFixtures.find(f => f.contextId === 581).tablePredicate, true);
});

test('context142 skips the special provider branch and admits the explicit default kind11 track', () => {
  for (const type of [0,4,1]) {
    const f = p.specialBranchFixtures.find(f => f.contextId === 142 && f.contextType === type);
    assert.equal(f.tablePredicate, false);
    assert.equal(f.takeSpecialBranch, false);
  }
  assert.equal(p.specialBranchFixtures.find(f => f.contextId === 581 && f.contextType === 0).takeSpecialBranch, true);
  assert.equal(p.specialBranchFixtures.find(f => f.contextId === 581 && f.contextType === 4).takeSpecialBranch, true);
  assert.equal(p.specialBranchFixtures.find(f => f.contextId === 581 && f.contextType === 1).takeSpecialBranch, false);
  const a = p.configuredDefaultAdmission;
  assert.equal(a.contextId, 142); assert.equal(a.localSkin, 0); assert.equal(a.effectiveSkinKey, 14200);
  assert.equal(a.ordinaryBranch, true); assert.equal(a.kind, 11); assert.deepEqual(a.ids, [14211]); assert.equal(a.allowed, true);
  for (const f of p.ordinaryDefaultFixtures) assert.equal(f.allowed, f.kind === 11);
  assert.match(a.meaning, /not observation of an active/);
  assert.ok(p.limits.some(l => l.includes('selected particle quality/LOD remain unobserved')));
});

test('predecessor assets and native predicate instructions retain their source hashes', () => {
  for (const r of p.predecessors) assert.equal(hash(read('public'+r.path)), r.sha256);
  for (const code of p.code) {
    assert.equal(hash(Buffer.from(code.bytesHex, 'hex')), code.sha256);
    assert.equal(code.runtimeEqualsRetainedLiveCode, true);
  }
  const predicate = p.code.find(c => c.rva === '0x22f3390');
  assert.ok(predicate.assembly.includes('22f33d8: ldr w8, [x0, #4]'));
  assert.ok(predicate.assembly.includes('22f33dc: cmp w8, w19'));
  const indexed = p.code.find(c => c.rva === '0x295567c');
  assert.ok(indexed.assembly.includes('295569c: add x8, x8, w19, uxtw #4'));
  assert.ok(indexed.assembly.includes('29556a4: ldr x0, [x8, #8]'));
});
