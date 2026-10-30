import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(fs.readFileSync(new URL('../public/reference/native-combat/angela-s2-passive-mark-gate.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
const ins=new Map(p.sourceCode.flatMap(c=>c.instructions.map(i=>[i.rva,`${i.mnemonic} ${i.operands}`])));
test('S2 gate keeps immutable coverage dependency and source captures',()=>{
 assert.equal(sha(fs.readFileSync(new URL('../'+p.coverageDependency.path,import.meta.url))),p.coverageDependency.sha256);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 for(const c of p.sourceCode)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.deepEqual(p.selected.markTracks,[5,6]);assert.equal(p.selected.requiredPredicateValue,false);
});
test('operator5 selects signed >= using captured initialized switch bytes',()=>{
 const jumps=Buffer.from(p.operator.jumpBytesHex,'hex');assert.equal(jumps[4],22);
 assert.equal(0x22cd354+jumps[4]*4,0x22cd3ac);assert.equal(ins.get('0x22cd3b8'),'cset w0, ge');
 assert.equal(p.selected.operatorType,5);assert.equal(p.selected.buffLayers,1);
});
test('buff query absence returns zero and false clears component predicate',()=>{
 assert.equal(p.slotTargets['s2-filter-count-slot'],'0x2fd9f08');assert.equal(ins.get('0x2fd9f6c'),'mov w0, wzr');
 assert.equal(ins.get('0x2e89508'),'tbnz w0, #0, #0x2e89510');assert.equal(ins.get('0x2e8950c'),'strb wzr, [x21, #0x50]');assert.equal(ins.get('0x2e89734'),'ldrb w8, [x0, #0x50]');
 assert.equal(p.result.absentPredicate,false);assert.equal(p.result.absentAdmitsMarkTracks,true);
 assert.equal(p.selected.buffId,225416);
});
