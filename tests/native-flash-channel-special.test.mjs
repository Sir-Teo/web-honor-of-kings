import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('public/reference/native-combat/flash-channel-special.json'));
test('Flash special predicate retains exact source byte and original code',()=>{
 assert.equal(sha(read(p.generator.path)),p.generator.sha256);
 for(const d of p.dependencies)assert.equal(sha(read(d.path)),d.sha256);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 const cd=JSON.parse(read('public/reference/native-combat/flash-cooldown.json'));
 assert.equal(Buffer.from(cd.sourceRow.bytesHex,'hex')[0xc5],p.source.exactByte);
 assert.equal(p.source.field.field,'bBIngnoreDisable');assert.equal(p.source.exactByte,0);
});
test('Whole native special predicate rejects Flash row and admits explicit byte1 counterfactual',()=>{
 assert.equal(p.fixtures.length,12);
 for(const f of p.fixtures){assert.equal(f.result,Number(f.counterfactualByte===1));assert.equal(f.slotRefCount,2);}
});
