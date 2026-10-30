import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const p=JSON.parse(await readFile('public/reference/native-combat/hou-yi-passive-gate.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('original self equality and buff-query stages require valid self and at least3 layers',()=>{
 assert.equal(p.fixtures.length,10);
 for(const f of p.fixtures){assert.equal(f.selfStageResult,f.preparedSelfAndCandidateSame);assert.equal(f.selectedStagesResult,f.preparedSelfAndCandidateSame&&f.matching169920Layers>=3);}
 assert.equal(p.fixtureContract.wholeAggregate,false);
 assert.ok(p.sourceStages.remainingAggregate.includes('doesnotemulatewholeaggregate'));
});
test('selected native self/count/comparator bytes and dependencies are pinned',async()=>{
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256);
});
