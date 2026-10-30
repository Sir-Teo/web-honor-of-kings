import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(read('public/reference/native-projectiles/hou-yi-lerp-phase.json'));
test('display phase evidence preserves the independent typed-world dependency and original bytes',()=>{
 assert.equal(sha(read('public/reference/native-projectiles/hou-yi-actor2-render-bridge.json')),proof.dependency.sha256);
 assert.equal(proof.dependency.sha256,'e7a32001dbb0fe5d1240e02fb96003d2807001a9e3a9b7ec2552e4d2be2b5e67');
 for(const c of proof.code){const bytes=Buffer.from(c.bytesHex,'hex');assert.equal(bytes.length,c.length);assert.equal(sha(bytes),c.sha256);}
 const phase=proof.code.find(x=>x.rva==='0x3546a60').assembly;
 assert(phase.findIndex(x=>x.includes('3546a70: blr x8'))<phase.findIndex(x=>x.includes('3546ac4: blr x19')));
 assert.equal(proof.callSlots['0x4b2d728'],'0x35c76c4');
});
test('original ARM64 primary dispatcher fixtures cover independent suppression and zero delta',()=>{
 assert.equal(proof.hostFixtures.length,20);
 for(const f of proof.hostFixtures){
  assert.equal(f.arithmeticStagesStubbed,true);
  const expected=[...(!f.positionSuppressed?['position']:[]),...(!f.rotationSuppressed?['quaternion']:[]),'offset'];
  assert.deepEqual(f.calls.map(x=>x.stage),expected);
  assert(f.calls.every(x=>x.deltaU32===f.deltaU32));
  assert(f.calls.every(x=>x.receiverOffset===(x.stage==='offset'?192:0)));
 }
 assert.equal(proof.hostFixtures.filter(f=>f.deltaU32===0).length,4);
});
test('phase proof cannot admit raw physical pose as an interpolated packet',()=>{
 assert.equal(proof.admission.logicalPoseToPreparedRenderPacket,false);
 assert.equal(proof.admission.wholeActor2ParticleCacheResolved,false);
 assert.equal(proof.position.fullArithmeticAdmitted,false);
 assert.equal(proof.quaternion.activeType5InputsAdmitted,false);
 assert(proof.transferBoundary.open.some(x=>x.includes('matching display Entity')));
});
