import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const proof=JSON.parse(readFileSync(new URL('../public/reference/native-combat/angela-s1-collision.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
const instructions=new Map(proof.code.flatMap(r=>r.instructions).map(i=>[i.rva,[i.mnemonic,i.operands]]));
test('registered collision schema and exact five ordinary source events are pinned',()=>{
 assert.equal(sha(readFileSync(new URL('../public/reference/native-combat/angela-s1-trajectory.json',import.meta.url))),proof.sourceTrajectory.sha256);
 assert.equal(proof.selectedChildren.length,5);
 for(const c of proof.selectedChildren){
  const t=c.track;assert.equal(t.eventClass,'AGE::SetCollisionTick');assert.equal(t.kind,0);assert.equal(t.enabled,true);assert.deepEqual(t.conditions,[]);
  assert.deepEqual(Object.fromEntries(t.events[0].properties.map(p=>[p.name,p.value])),{targetId:2,type:0,Pos:[0,0,-500],Size:[1500,8000,1500],Radius:1500});
 }
 for(const c of Object.values(proof.captures))assert.equal(sha(Buffer.from(c.hex,'hex')),c.receipt.sha256);
});
test('own event type0 selects box case and does not consume serialized sphere radius',()=>{
 const b=Buffer.from(proof.captures['set-collision-type-jump'].hex,'hex');
 const targets=Array.from({length:9},(_,i)=>'0x'+(0x2a77a88+4*b.readUInt16LE(i*2)).toString(16));
 assert.deepEqual(targets,proof.binding.switch.targets);
 assert.equal(targets[0],'0x2a77a88');assert.equal(targets[1],'0x2a77b14');
 assert.deepEqual(instructions.get('0x2a77a90'),['mov','w1, #1']);
 assert.deepEqual(instructions.get('0x2a77ad0'),['add','x23, x0, #0x74']);
 assert.deepEqual(instructions.get('0x2a77b64'),['add','x3, x0, #0xa8']);
 assert.equal(proof.ordinaryGeometry.type,'VCollisionBox');assert.equal(proof.ordinaryGeometry.radiusUsed,false);
});
test('registered event factory and boxed half-extents have exact native width semantics',()=>{
 const c=Buffer.from(proof.captures['set-collision-event-class-tail'].hex,'hex');
 assert.equal(c.readBigUInt64LE(16)-0x72faec6000n,0x39fa394n);
 assert.equal(proof.staticPointerFixups['0x4a05540'],'0x2a797ec');
 assert.equal(proof.staticPointerFixups['0x4aaf348'],'0x2a77614');
 assert.deepEqual(proof.ordinaryGeometry.fullSizeRaw.map(v=>v>>1),[750,4000,750]);
 assert.deepEqual(proof.ordinaryGeometry.halfExtentsRaw,[750,4000,750]);
 assert.deepEqual(instructions.get('0x3891850'),['asr','w11, w8, #1']);
 assert.deepEqual(instructions.get('0x3891854'),['asr','w9, w9, #1']);
 assert.deepEqual(instructions.get('0x389185c'),['asr','w10, w10, #1']);
 assert.equal((-3)>>1,-2); // ASR is floor, not truncation toward zero.
});
test('geometry admission does not claim native hit-query or scheduling parity',()=>{
 assert.equal(proof.admission.selectedEventToBoxTypeClosed,true);
 assert.equal(proof.admission.singleOrdinaryBoxDimensionsClosed,true);
 assert.equal(proof.admission.fullHitQueryClosed,false);
 assert.ok(proof.admission.conditions.some(x=>x.includes('bit2 clear')));
 assert.ok(proof.admission.gaps.some(x=>x.includes('swept')));
});
