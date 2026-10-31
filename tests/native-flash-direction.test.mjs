import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {optionalReferenceInputAvailable} from './helpers/optional-reference-input.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const proof=JSON.parse(readFileSync('public/reference/native-combat/flash-direction.json'));
const source=JSON.parse(readFileSync('public/reference/native-combat/flash-source.json'));
test('Flash direction retains portable native literal and instruction receipts',()=>{
 for(const r of [proof.generator,proof.nativeSource,...proof.dependencies,proof.sourceKindJump]){
  if(!isAbsolute(r.path)||optionalReferenceInputAvailable(r.path))assert.equal(sha(readFileSync(r.path)),r.sha256,r.path);
 }
 for(const c of proof.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.length);assert.equal(sha(b),c.sha256);}
 for(const k of proof.keys){const b=Buffer.from(k.literalHex,'hex');assert.equal(b.toString(),k.name+'\0');assert.equal(sha(b),k.literalSha256);}
 const [aim,record]=proof.keys;
 assert.deepEqual([aim.name,aim.gotSlot,aim.pointerCell,aim.keyObject],['_TargetDir','0x49b0bf8','0x4a58468','0x4d5b4a0']);
 assert.deepEqual([record.name,record.gotSlot,record.pointerCell,record.keyObject],['ChageDirByFlush','0x49b0bb0','0x4a584e8','0x4d5ca70']);
 assert.notEqual(aim.keyObject,record.keyObject);
});
test('captured source-kind switch and12 publication fixtures preserve explicit direction inputs',()=>{
 const b=Buffer.from(proof.sourceKindJump.bytesHex,'hex');assert.equal(sha(b),proof.sourceKindJump.sha256);assert.equal(b.toString('hex'),'00002b2f560a0a');
 for(let i=0;i<b.length;i++)assert.equal('0x'+(0x2d29540+b[i]*4).toString(16),proof.sourceKindJump.targets[i]);
 assert.equal(proof.sourceKindJump.targets['5'],'0x2d29568');assert.equal(proof.sourceKindJump.targets['6'],'0x2d29568');
 assert.equal(proof.publicationFixtures.length,12);
 for(const f of proof.publicationFixtures){
  assert.ok([5,6].includes(f.kind));assert.equal(f.integerCell,true);assert.equal(f.calls.length,1);
  assert.equal(f.calls[0].keyObject,proof.keys[0].keyObject);assert.deepEqual(f.calls[0].vector,f.executionDirection);
 }
 assert.match(proof.contract.input,/SUC\+20 packed direction ->execution\+28/);
 assert.match(proof.fixtureStubs.join(' '),/without executing dictionary allocation/);
});
test('typed VInt3 reads reject missing and mismatched values without copying',()=>{
 assert.equal(proof.typedReadFixtures.length,3);
 for(const f of proof.typedReadFixtures){
  assert.equal(f.success,f.found&&f.correctVariantType);const b=Buffer.from(f.outputHex,'hex');
  if(f.success)assert.deepEqual([b.readInt32LE(0),b.readInt32LE(4),b.readInt32LE(8)],f.vector);
  else assert.equal(f.outputHex,'cccccccccccccccccccccccc');
 }
});
test('authored Flash flags and recorded direction remain separate from ongoing spell coupling',()=>{
 const schema=source.usedSchemas.find(s=>s.eventClass==='AGE::MoveActorDuration');
 assert.equal(schema.properties.find(p=>p.name==='bUseSkillDir').nativeFieldOffset,0x144);
 assert.equal(schema.properties.find(p=>p.name==='bRecordFlashDir').nativeFieldOffset,0x169);
 const program=source.programs.find(p=>p.key===source.roots[0].rootProgramKey);
 const move=program.tracks.find(t=>t.eventClass==='AGE::MoveActorDuration');
 for(const name of ['bUseSkillDir','bRecordFlashDir'])assert.equal(move.events[0].properties.find(p=>p.name===name).value,true);
 const record=proof.code.find(c=>c.name==='Record flash direction');
 assert.ok(record.instructions.includes('38180a4: add x0, x0, #0x169'));
 const remove=proof.code.find(c=>c.name==='Remove recorded direction');
 assert.ok(remove.instructions.includes('38182d4: blr x8'));assert.ok(remove.instructions.includes('38182ec: blr x8'));
 assert.match(proof.contract.record,/Separate helper looks up and removes that key/);
 assert.match(proof.contract.presence,/not proof of a specific ongoing spell direction mutation/);
 assert.match(proof.limits.join(' '),/Flash-selected active source kind remain unbound/);
});
