import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const proof=JSON.parse(readFileSync(new URL('../public/reference/native-combat/angela-s1-hit2d.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
const ins=new Map(proof.code.flatMap(r=>r.instructions).map(i=>[i.rva,[i.mnemonic,i.operands]]));
test('2D proof pins immutable collision proof and all selected flags',()=>{
 for(const d of Object.values(proof.dependencies))assert.equal(sha(readFileSync(new URL('../public'+d.url,import.meta.url))),d.sha256);
 assert.equal(proof.selectedHitTracks.length,10);
 for(const s of proof.selectedHitTracks)for(const e of s.track.events){
  const p=Object.fromEntries(e.properties.map(v=>[v.name,v.value]));assert.equal(p.bApplyIntersects2D,true);assert.equal(p.bEdgeCheck,undefined);assert.equal(p.bTargetOnlyCheckLocation,undefined);
 }
 for(const c of Object.values(proof.captures))assert.equal(sha(Buffer.from(c.hex,'hex')),c.receipt.sha256);
});
test('ordinary omitted flags are zero and failed 2D overlap retains 3D fallback',()=>{
 assert.deepEqual(ins.get('0x3512cc0'),['add','x10, x19, #0x27b']);
 assert.deepEqual(ins.get('0x3512cdc'),['str','xzr, [x10]']);
 assert.deepEqual(ins.get('0x3512cc8'),['add','x8, x19, #0x294']);
 assert.deepEqual(ins.get('0x3512cec'),['str','q0, [x8]']);
 assert.deepEqual(ins.get('0x2f4ac20'),['mov','w1, #0xa4']);
 assert.deepEqual(ins.get('0x2f4ac88'),['tbz','w0, #0, #0x2f4ab2c']);
 assert.equal(proof.staticPointerFixups['0x4b50728'],'0x3886244');
 assert.equal(proof.staticPointerFixups['0x4b50738'],'0x3886680');
});
test('retained type masks route target sphere/box against trigger box to callback1',()=>{
 const dispatch=(first,second)=>{
  if((proof.dispatch.masks[first]>>>second)&1)return {callback:proof.dispatch.callbackRvas[second],reverse:false};
  if((proof.dispatch.masks[second]>>>first)&1)return {callback:proof.dispatch.callbackRvas[first],reverse:true};
  return null;
 };
 assert.deepEqual(dispatch(2,1),{callback:'0x3e2a7b4',reverse:false});
 assert.deepEqual(dispatch(1,1),{callback:'0x3e2a7b4',reverse:false});
 assert.equal(dispatch(0,1),null);
 assert.equal(proof.staticPointerFixups['0x4b517c0'],'0x3892e18');
 assert.equal(proof.staticPointerFixups['0x4b517a0'],'0x3892850');
});
test('aligned closest-point subset includes tangency and corners without guessed actor radius',()=>{
 for(const f of proof.cardinalBoxSphereFixtures){
  const cx=Math.max(-750,Math.min(750,f.relativeX));const cz=Math.max(-750,Math.min(750,f.relativeZ));
  const d=(f.relativeX-cx)**2+(f.relativeZ-cz)**2;
  assert.equal(d,f.squaredDistanceToBox);assert.equal(d<=f.callerSuppliedTargetRadius**2,f.overlap);
 }
 assert.equal(proof.cardinalBoxSphereFixtures.find(f=>f.relativeX===850).overlap,true);
 assert.equal(proof.cardinalBoxSphereFixtures.find(f=>f.relativeX===851).overlap,false);
 assert.equal(proof.cardinalBoxSphereFixtures.find(f=>f.relativeX===810).overlap,true);
 assert.equal(proof.cardinalBoxSphereFixtures.find(f=>f.relativeX===811).overlap,false);
 assert.equal(proof.admission.ordinarySupportedPairConsumerClosed,true);
 assert.equal(proof.admission.allTargetsOrFullDispatchClosed,false);
});
