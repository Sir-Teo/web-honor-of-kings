import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const bytes=await readFile('public/reference/native-combat/angela-s1-actor-cleanup.json'),proof=JSON.parse(bytes),prior=await readFile('public/reference/native-combat/angela-s1-repeat.json');
const sha=b=>createHash('sha256').update(b).digest('hex');
test('retained cleanup consumer removes selected142100 default rule while preserving the explicit native mask exemptions',()=>{
 assert.equal(proof.source.priorProofSha256,sha(prior));assert.equal(proof.source.combineId,142100);assert.deepEqual(proof.source.clearRule,{offset:84,value:0,metadataName:'bClearRule'});assert.equal(proof.source.effectType.offset,116);assert.equal(proof.source.effectType.value,1);
 assert.equal(proof.controllerCleanup.keepMask,0xa4);assert.deepEqual(proof.controllerCleanup.keepRules,[2,5,7]);
 const names=new Map(proof.clearRuleEnum.values.map(e=>[e.name,e.value]));assert.equal(names.get('RES_SKILLFUNC_CLEAR_DEFAULT'),0);assert.equal(names.get('RES_SKILLFUNC_CLEAR_DEAD'),2);assert.equal(names.get('RES_SKILLFUNC_CLEAR_NOTIMMEDIATEREVIVE'),5);assert.equal(names.get('RES_SKILLFUNC_CLEAR_NOTSUICIDEDEAD'),7);
 assert.deepEqual(proof.fixtures.map(f=>f.stopped),[true,false,false,false,false,true]);
 const code=proof.code.find(row=>row.name==='clear-rule bit-mask consumer').assembly.join('\n');assert.match(code,/ldrb w9, \[x8, #0x54\]/);assert.match(code,/lsr w9, w10, w9/);assert.match(code,/tbnz w9, #0/);assert.match(code,/ldrb w8, \[x8, #0x74\]/);assert.match(code,/cmp w8, #3/);assert.match(code,/ldr x8, \[x8, #0x78\]/);
});
test('component cleanup and context stop bind the same ActionStop callback path as ordinary completion',()=>{
 const dispatch=proof.code.find(row=>row.name==='component virtual70 forwards zeros to clear-all').assembly.join('\n');assert.match(dispatch,/mov w1, wzr/);assert.match(dispatch,/mov w2, wzr/);assert.match(dispatch,/mov w3, wzr/);assert.match(dispatch,/ldr x4, \[x8, #0x100\]/);
 const context=proof.code.find(row=>row.name==='base context stop forwards to action stop').assembly.join('\n');assert.match(context,/ldr x0, \[x20, #0x28\]!/);assert.match(context,/ldr x8, \[x8, #0x370\]/);assert.match(proof.componentCleanup.contextStop,/2d26068/);
 assert.equal(Object.keys(proof.receipts).length,10);assert.ok(proof.liveCodeChecks.every(check=>check.retainedRuntimeCodeEqualsFreshPassiveRead));
 for(const receipt of Object.values(proof.receipts)){assert.equal(receipt.pid,3236);assert.equal(receipt.sha256.length,64);assert.match(receipt.method,/no ptrace or target invocation/);}
});
test('cleanup treatment is kept separate from unproved upstream death and global scheduler admission',()=>{
 assert.equal(proof.controllerCleanup.upstreamDeathClassificationClosed,false);assert.ok(proof.limits.some(limit=>limit.includes('every death/revive')));assert.match(proof.adapterRecommendation.ordering,/Do not bulk-expire/);assert.match(proof.adapterRecommendation.deathAndRespawn,/actorLifecycleChanged/);assert.match(proof.adapterRecommendation.newActionTick,/avoid ticking it again/);
});
