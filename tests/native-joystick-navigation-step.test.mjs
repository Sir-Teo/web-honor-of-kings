import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(readFileSync('public/reference/native-navigation/joystick-navigation-step.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const ins=a=>p.code.flatMap(c=>c.instructions).find(i=>i.rva===a);
test('ordinary direction B0 navigation precedes independent correction',()=>{
 assert.equal(p.selectedNormalCommand.kind10,2);
 assert.deepEqual(p.selectedNormalCommand.functions,{'0xa0':'0x26a0624','0xb0':'0x26a079c'});
 assert.equal(p.endpoint.f4,1);assert.equal(p.endpoint.e4,0);assert.equal(p.endpoint.e7,0);
 assert.equal(p.endpoint.arrayCount74,0);assert.equal(p.endpoint.selectedPrimary,'0x6ee8d1d758');
 assert.equal(p.sourceFixups['0x4b4a868'],'0x3802844');assert.equal(p.sourceFixups['0x4b2c6b8'],'0x35b42bc');
 assert.equal(ins('0x26a1bfc').mnemonic,'blr');assert.equal(ins('0x26a1c18').mnemonic,'blr');
 assert.equal(p.admission.conditionalDirectionToPrimaryNavigationSourceJoined,true);
});
test('Entity1e0 is node include mask129 and does not establish radius',()=>{
 assert.equal(p.endpoint.entity1e0Raw,129);assert.equal(p.endpoint.mask1e8,0);assert.equal(p.endpoint.navigationDc,0);
 assert.equal(ins('0x2384284').operands,'w24, [x0, #0x1e0]');
 assert.equal(ins('0x23842c8').operands,'w7, w24');
 assert.equal(ins('0x35b46a8').operands,'w2, [sp, #0x6c]');
 assert.equal(ins('0x3df4d10').mnemonic,'tst');assert.equal(ins('0x3df4d10').operands,'w8, w9');
 assert.equal(p.admission.includeMask129ArgumentSourceJoined,true);assert.equal(p.admission.geometricRadius129Claim,false);
 const prior=JSON.parse(readFileSync('public/reference/native-navigation/player-request-routes.json'));
 assert.equal(prior.admission.destinationRequestRadiusRawEstablished,false);
});
test('new navigation bridge remains conditional and source dependencies are coherent',()=>{
 for(const k of ['sameReceiverDuringQueryObserved','nativeQueryResultObserved','fullCollisionArithmeticPorted','browserWalkabilityChangeMade','additionalGestureExecuted'])assert.equal(p.admission[k],false);
 for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const d of Object.values(p.dependencies))assert.equal(sha(readFileSync('public'+d.url)),d.sha256);
 assert.ok(p.receipts.length>30);
});
