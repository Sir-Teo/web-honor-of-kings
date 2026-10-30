import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const proof=JSON.parse(await readFile('public/reference/native-combat/angela-passive-layer-amount.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('passive layer amount binds unchanged142900 record and the nonzero S224 parameter multiplier before division',async()=>{
 assert.equal(sha(await readFile('public/reference/native-combat/angela-passive-mark.json')),proof.sourceProofs.passiveMarkSha256);assert.equal(sha(await readFile('public/reference/native-combat/angela-s1-amount.json')),proof.sourceProofs.amountConsumerSha256);assert.equal(sha(await readFile('public/reference/native-combat/angela-passive-target-recipient.json')),proof.sourceProofs.targetRecipientSha256);
 assert.equal(proof.source.combineId,142900);assert.deepEqual(proof.source.record.parameters,[0,10,0,200,...Array(15).fill(0)]);assert.deepEqual(proof.source.record.growth,Array(19).fill(0));assert.equal(proof.source.markMaxLayer,10);assert.equal(proof.source.markMinTriggerLayer,1);assert.equal(proof.source.markCostLayer,0);
 const code=proof.code.find(range=>range.name.startsWith('parameter reader')).assembly.join('\n');assert.match(code,/2eacd98: ldr w9, \[x19, #0x224\]/);assert.match(code,/2eacda0: cbnz w9, #0x2eacdc8/);assert.match(code,/2eacdc8: mul w20, w9, w8/);
 const builder=proof.code.find(range=>range.name.startsWith('hurt builder')).assembly.join('\n');assert.equal((builder.match(/mov w2, #1/g)??[]).length,3);for(const field of ['104','108','10c'])assert.match(builder,new RegExp(`str w0, \\[x19, #0x${field}\\]`));
});
test('multi-layer baseline preserves parameter-before-division rounding rather than multiplying rounded one-layer damage',()=>{
 const f=proof.fixtures.find(f=>f.magicAttackSnapshot===333&&f.capturedMarkLayer===3);assert.equal(f.flatAfterParameterOverlay,30);assert.equal(f.magicCoefficientAfterParameterOverlay,600);assert.equal(f.magicTermAfterSigned64Division,19);assert.equal(f.ordinaryBaseline,49);assert.equal(f.wrongPostTruncationMultiplication,48);
 const g=proof.fixtures.find(f=>f.magicAttackSnapshot===49&&f.capturedMarkLayer===10);assert.equal(g.ordinaryBaseline,109);assert.equal(g.wrongPostTruncationMultiplication,100);
 assert.match(proof.formula.zeroWordScope,/separate BuffContext\/default fallback/);assert.equal(proof.upstreamAdmission.P1E2HitTriggerToP1E1ExecutionContextLayerForwardingClosed,true);assert.equal(proof.upstreamAdmission.capturedMarkCountReachesParameterMultiplierClosed,true);assert.equal(proof.supersedingTargetRecipient.selectedTargetRouteClosed,true);assert.equal(proof.supersedingTargetRecipient.recipient,'marked target');assert.equal(proof.upstreamProducerBridge,undefined);assert.match(proof.upstreamAdmission.auditCorrection,/SELF combine/);assert.equal(proof.upstreamAdmission.fullPassiveDispatchAdmitted,false);
});
