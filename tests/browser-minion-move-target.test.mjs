import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compileSimulation} from '../scripts/simulation.mjs';
const {nativeMinionMoveTargetStatus:status}=await compileSimulation("export{nativeMinionMoveTargetStatus}from'./native-minion-move-target';");
const proof=JSON.parse(await readFile('public/reference/native-minion-behavior/move-target.json','utf8'));
test('movement action retains exact registered method, full original helpers and source dependencies',async()=>{
 const sha=b=>createHash('sha256').update(b).digest('hex');
 for(const d of proof.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256,d.url);
 for(const c of proof.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256,c.rva);
 assert.equal(proof.registration.hash,0x63589814);assert.equal(proof.registration.binding.leafRva,'0x2d118d0');
 assert.equal(proof.registration.binding.steps[0].cellRva,'0x4acf2a0');
 for(const [rva,length]of [['0x2d118d0',0x6f0],['0x368c0a0',0x60],['0x38760ec',0x58]])assert.ok(proof.code.some(c=>c.rva===rva&&c.length===length));
});
test('1026 original movement fixtures preserve search-before-reach ordering and exact move requests',()=>{
 assert.equal(proof.fixtures.length,1026);
 for(const f of proof.fixtures){
  const invalid=f.attackable===false||f.targetState===1||f.targetControllerValid===false||f.sourceControllerValid===false||f.slotValid===false;
  assert.equal(invalid?2:status(f.dxRaw,f.dzRaw,f.searchRangeRaw,proof.skills[f.skillId].configuredRangeRaw,f.targetExtentRaw,f.targetRangeExtensionRaw??0),f.status,JSON.stringify(f));
  assert.equal(f.sourceRefCountAfter,10);assert.equal(f.targetRefCountAfter,11);
  if(f.status===3){assert.equal(f.calls.length,1);assert.deepEqual(f.calls[0],{method:'move',pointRaw:[10000+f.dxRaw,0,-10000+f.dzRaw],arguments:[0,1,0,0,0],stackFlags:[1,0,0]});}
  else assert.deepEqual(f.calls.map(c=>c.method),f.status===1?[]:f.slotValid===false?['clear-target']:['terminate','clear-target']);
 }
 assert.ok(proof.fixtures.some(f=>f.searchRangeRaw===1000&&f.dxRaw===1500&&f.status===2));
 assert.ok(proof.fixtures.some(f=>f.dxRaw===8500&&f.status===3));
 assert.ok(proof.fixtures.some(f=>f.dxRaw===8501&&f.status===2));
});
