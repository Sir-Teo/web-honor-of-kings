import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {optionalReferenceInputAvailable as available} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),p=JSON.parse(readFileSync('public/reference/native-combat/flash-lifecycle.json'));
test('Flash lifecycle retains exact native code, original generator and input proof receipts',()=>{
 for(const r of [p.generator,...p.dependencies])assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 if(available(p.nativeSource.path))assert.equal(sha(readFileSync(p.nativeSource.path)),p.nativeSource.sha256);
 for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);assert.equal(c.instructions.length,c.length/4);}
 assert.equal(p.pointerFixups['0x4b4b158'],'0x381a62c');assert.equal(p.pointerFixups['0x4b4ae68'],'0x380d390');assert.equal(p.pointerFixups['0x4b4ae98'],'0x380fbb0');assert.equal(p.pointerFixups['0x4b4af28'],'0x381221c');
});
test('original Flash bind caches IgnoreCollision intoC5 independently of keepY without declaring postEnter unchanged',()=>{
 assert.deepEqual(p.bindFixtures,[false,true].map(keepY=>({keepY,speed28:1000000,distance38:4000,stayCurrentC4:0,ignoreCollisionC5:1})));
 assert.match(p.contract.postBind,/not an unconditional postEnter/);
 const bind=p.code.find(c=>c.rva==='0x381a62c').instructions;
 assert.ok(bind.includes('381a89c: add x0, x20, #0x153'));assert.ok(bind.includes('381a8c4: strb w8, [x19, #0xc5]'));
});
test('NORMALUpdate wrapper forwards event-relative integer directly and literal teleport selects same-call worker',()=>{
 assert.deepEqual(p.wrapperFixtures.map(f=>f.relativeMs),[0,1,66,100,132]);
 for(const f of p.wrapperFixtures)assert.deepEqual(f.calls,[{kind:'MoveActor context Update',context:'0x200038',action:'0x201000',relativeMs:f.relativeMs},{kind:'base Duration Update',relativeMs:f.relativeMs}]);
 assert.deepEqual(p.teleportDispatchFixtures.map(f=>f.requests.length),[0,1]);
 assert.equal(p.teleportDispatchFixtures[1].requests[0].context,'0x200000');assert.equal(p.teleportDispatchFixtures[1].stoppedAt,'0x380dc64');
 assert.match(p.contract.ordinaryUpdate,/No separate Actor-tick ownership/);
 assert.match(p.teleportDispatchFixtures[1].boundary,/earlier context Update guards admitted/);
});
test('original0..100 duration callbacks distinguish first66 update, exact100 and late Enter-plus-Leave',()=>{
 assert.deepEqual(p.durationFixtures.map(f=>[f.currentMs,f.preparedActive,f.events]),[
  [0,false,[]],[1,false,[['enter',1],['update',1]]],[66,false,[['enter',66],['update',66]]],
  [100,true,[['update',100]]],[101,true,[['leave',101]]],[132,false,[['enter',132],['leave',132]]],[200,false,[['enter',200],['leave',200]]],
 ]);
 assert.match(p.contract.notMoveInActorSlot,/does not establish movement tick ownership/);
 assert.match(p.contract.late,/final-correction worker381221c/);
 assert.match(p.limits.join(' '),/must not be replaced by a zero-motion assumption/);
});
