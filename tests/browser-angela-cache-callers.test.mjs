import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const proof=JSON.parse(await readFile('public/reference/native-combat/angela-cache-callers.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('additional cache callers retain complete original bodies and their source dependencies',async()=>{
 for(const file of [proof.generator,proof.harness])assert.equal(sha(await readFile(file.path)),file.sha256,file.path);
 for(const dep of proof.dependencies)assert.equal(sha(await readFile('public'+dep.url)),dep.sha256,dep.url);
 assert.deepEqual(proof.code.map(c=>[c.rva,c.length]),[['0x2d0f0a0',0x8c],['0x31f3334',0x270],['0x2c5fd2c',0x1a4]]);
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 assert.deepEqual(proof.relocations.slice(0,2),[{cell:'0x4ac74b8',target:'0x2c60fec'},{cell:'0x4b02150',target:'0x31f3334'}]);
});

for(const row of proof.fixtures)test(`${row.caller} original cache guard: ${row.state}`,()=>{
 assert.deepEqual(row.skillOnlyFlags,{d4:0,commonAC:0});
 assert.deepEqual(row.slotsBefore,[2,3]);assert.deepEqual(row.slotsAfter,row.slotsBefore);
 const attempt=row.state==='common-present';
 assert.deepEqual(row.calls.filter(c=>c.kind==='cache-use-endpoint'),attempt?[{kind:'cache-use-endpoint',cache:true,actor:true,actorGeneration:7,flags:[0,0,1,0,0]}]:[]);
 if(row.state==='skill-only'||row.state==='common-cleared')assert.equal(row.flags.commonAC,0);
 else assert.equal(row.flags.commonAC,1);
 assert.equal(row.flags.d4,row.state==='no-pending'?1:0);
 if(row.caller==='actor-context')assert.equal(row.returned,Number(attempt),'caller returns an attempt even when cache-use returns false');
 else{assert.equal(row.returned,0x77);assert.deepEqual(row.calls.at(-1),{kind:'FSM-continuation-endpoint',branch:attempt?'common':'other',payload:0x1234,status:0x17});}
});
