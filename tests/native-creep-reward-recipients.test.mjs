import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=await readFile('public/reference/native-entities/creep-reward-recipients.json');
const p=JSON.parse(raw);
test('ordinary recipient addendum pins unchanged dependencies and exact source bytes',async()=>{
 assert.equal(sha(raw),'c0235fd2c4e2bddbc837477dcbc36c9a02c039f5d2cf18af05fe30c984d007d3');
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.byteLength);assert.equal(sha(b),c.sha256);}
 assert.equal(p.victimOrigin.closed,true);assert.equal(p.victimOrigin.chain.length,5);
 assert.equal(p.range.chooseType,2);assert.equal(p.lastKill.chooseType,3);
 assert.equal(p.admission.actualCreditRemap,false);assert.equal(p.admission.actualSelectedGroup4,false);assert.equal(p.admission.finalAwardCommitted,false);
});
test('12 original eligibility fixtures distinguish forced dead rejection from authored dead allowance',()=>{
 assert.equal(p.eligibilityFixtures.length,12);
 for(const f of p.eligibilityFixtures){assert.equal(f.originalArm64,true);assert.equal(f.result,Number(f.controllerState50!==1||(!f.forcedDeadReject&&f.memberDeadAddIncome!==0)));}
 assert.equal(p.eligibilityFixtures.find(f=>f.controllerState50===1&&f.forcedDeadReject===1&&f.memberDeadAddIncome===1).result,0);
 assert.equal(p.eligibilityFixtures.find(f=>f.controllerState50===1&&f.forcedDeadReject===0&&f.memberDeadAddIncome===1).result,1);
});
