import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('public/reference/native-combat/skill-cdr-initialization.json'));
test('Property19 initialization receipts bind generator, dependencies and exact code',()=>{
 assert.equal(sha(read(p.generator.path)),p.generator.sha256);
 for(const d of p.dependencies)assert.equal(sha(read(d.path)),d.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(sha(Buffer.from(p.ratioLiteral.bytesHex,'hex')),p.ratioLiteral.receipt.sha256);
});
test('Whole ordinary virtual110 creator initializes property19 with inactive callback and neutral totals',()=>{
 assert.equal(p.fixtures.length,9);
 for(const f of p.fixtures){assert.equal(f.propertyId,19);assert.equal(f.callbackPointer,0);assert.equal(f.modifierPointer,f.getterPointer);assert.equal(f.base48,0);assert.equal(f.growth4c,0);assert.equal(f.extra54,0);assert.equal(f.ratio60,10000);assert.equal(f.selectorCalls.length,1);assert.equal(f.selectorCalls[0].calculator,0);}
 assert.deepEqual(p.virtual110Families.map(f=>f.entry),['0x2fd0bfc','0x2fd32c4','0x2fd0bfc','0x2fd0bfc']);
});
