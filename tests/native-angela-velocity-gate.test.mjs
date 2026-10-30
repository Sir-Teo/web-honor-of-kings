import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('../public/reference/native-combat/angela-s1-velocity-gate.json'));
test('all five original child predicates use explicit one layer with omitted equality operator',()=>{
 assert.equal(p.source.children.length,5);
 for(const c of p.source.children){
  assert.deepEqual(c.predicateTracks.map(t=>t.events[0].properties.find(q=>q.name==='buffId').value),[585510,585511,585512]);
  for(const t of c.predicateTracks){assert.equal(t.eventClass,'AGE::FilterTargetType');assert.ok(t.events[0].properties.every(q=>![36,62].includes(q.propertyIndex)));assert.equal(t.events[0].properties.find(q=>q.name==='buffLayers').value,1);}
  assert.deepEqual(c.ordinaryAbsentPredicateResults,[false,false,false]);assert.equal(c.admittedVelocity,13000);
 }
 assert.equal(p.defaults.operatorType.value,3);assert.equal(p.defaults.tailOverwriteGate.value,0);
});
test('native Tick-specific consumers close absent query and false publication',()=>{
 assert.equal(p.slots['0x4ac6eb0'],'0x2c56eb8');assert.equal(p.slots['0x4a4a9b8'],'0x22cc51c');assert.equal(p.slots['0x4ac6fd8'],'0x2c58838');
 const asm=[...p.code,...p.runtimeCode].flatMap(c=>c.assembly).join('\n');
 assert.match(asm,/2c56fc8: blr x8/);assert.match(asm,/2c56fd0: strb wzr, \[x19, #0x2e\]/);
 assert.match(asm,/2c57d88: cmp w8, #1/);assert.match(asm,/2c57d8c: b.lt #0x2c57de4/);
 assert.match(asm,/2a99f9c: ldr x8, \[x8, #0xc8\]/);assert.match(asm,/2a99fb0: and w2, w0, #1/);
 assert.equal(p.conclusion.lowVelocity13000Admitted,true);assert.equal(p.conclusion.highVelocity17000Admitted,false);
});
test('post-query tail cannot restore an absent-buff false under captured defaults',()=>{
 const ranges=p.runtimeCode.filter(c=>['0x2c56d94','0x2c57688','0x2c57d48'].includes(c.rva));
 const stores=ranges.flatMap(c=>c.assembly).filter(s=>/strb .*\[x19, #0x2e\]/.test(s));
 assert.ok(stores.length>=5);
 for(const s of stores)if(!s.startsWith('2c57de0:'))assert.match(s,/strb wzr,/);
 assert.ok(stores.some(s=>s.startsWith('2c57de0:')));
 assert.equal(p.defaults.tailOverwriteGate.name,'HeroMainProperty');assert.equal(p.defaults.tailOverwriteGate.value,0);
});
test('existing trajectory/integration and shared S2 helper proofs remain hash-bound',()=>{
 assert.equal(p.source.trajectorySha256,hash(read('../public/reference/native-combat/angela-s1-trajectory.json')));
 assert.equal(p.source.integrationSha256,hash(read('../public/reference/native-combat/projectile-integration.json')));
 assert.equal(p.sharedConsumerProof.sha256,hash(read('../public/reference/native-combat/angela-s2-passive-mark-gate.json')));
 for(const c of Object.values(p.captures))assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 for(const c of [...p.code,...p.runtimeCode])assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
