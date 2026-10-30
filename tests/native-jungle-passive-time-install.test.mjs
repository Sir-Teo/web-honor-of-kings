import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const b=await readFile('public/reference/native-entities/jungle-passive-time-install.json'),p=JSON.parse(b);
test('original whole base/time init copies all seven physical parameters before derived installation',()=>{
 for(const f of p.fixtures){assert.deepEqual(f.baseParameters,f.rowParameters);assert.equal(f.delayC0,f.rowParameters[0]);assert.equal(f.maxCountC4,f.rowParameters[1]>0?f.rowParameters[1]:2147483647);assert.equal(f.dependencyC8,f.rowParameters[3]);assert.equal(f.countCC,0);assert.equal(f.elapsedD0,0);}
 assert.notEqual(p.fixtures[1].rowParameters[2],p.fixtures[1].rowParameters[3]);
});
test('separately recorded tail boundary stays explicit in immutable initial proof',()=>{
 assert.ok(p.fixtures.every(f=>f.calls.length===1&&f.calls[0]==='derived-post-init'));
 assert.equal(createHash('sha256').update(b).digest('hex'),'68e7dd96b57ea38c57cf819fffdfd17b716410fc2a5d99fd7ca9dd5557459423');
});
test('new whole real zero-group tail does not execute an action during initialization',async()=>{
 const q=JSON.parse(await readFile('public/reference/native-entities/jungle-passive-time-tail.json'));
 assert.equal(q.fixtures.length,4);assert.ok(q.fixtures.every(f=>f.calls.length===0&&f.countCC===0&&f.elapsedD0===0));
 assert.equal(q.dependency.sha256,createHash('sha256').update(b).digest('hex'));
 assert.equal(createHash('sha256').update(Buffer.from(q.additionalSource.bytesHex,'hex')).digest('hex'),q.additionalSource.sha256);
});
