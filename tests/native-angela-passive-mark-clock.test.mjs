import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const p=JSON.parse(fs.readFileSync(new URL('../public/reference/native-combat/angela-passive-mark-clock.json',import.meta.url)));
const hash=b=>createHash('sha256').update(b).digest('hex');
const instructions=new Map(p.sourceCode.flatMap(r=>r.instructions.map(i=>[i.rva,`${i.mnemonic} ${i.operands}`])));
test('clock proof retains exact source bytes, receipts and stable mark dependency',()=>{
 const base=fs.readFileSync(new URL('../'+p.baseProof.path,import.meta.url));assert.equal(hash(base),p.baseProof.sha256);
 for(const c of Object.values(p.captures)){const b=Buffer.from(c.bytesHex,'hex');assert.equal(hash(b),c.receipt.sha256);assert.equal(b.length,c.receipt.length);}
 for(const r of p.sourceCode)assert.equal(hash(Buffer.from(r.bytesHex,'hex')),r.sha256);
});
test('logical delta chain is source bound through actual BuffComponent vtable and mark slots',()=>{
 assert.equal(instructions.get('0x38770d0'),'mov w19, w1');assert.equal(instructions.get('0x3877258'),'mov w1, w19');
 const v=Buffer.from(p.captures['host-buff-component-vtable'].bytesHex,'hex');assert.equal(Number(v.readBigUInt64LE(0x90)&0xffffffffffffffn)-Number(BigInt(p.context.gameCoreLoadBias)),0x2fd6bbc);
 assert.equal(p.slotTargets['mark-rule-clock-slot'],'0x2b20180');assert.equal(p.slotTargets['mark-elapsed-update-slot'],'0x2eba7ec');
 assert.equal(p.clock.upstreamFrameCadenceProved,false);
});
test('3000 is inclusive expiration and clears layers through SetLayer without claiming removal',()=>{
 assert.equal(p.lastMaxTime,3000);assert.equal(instructions.get('0x2eba78c'),'ldr w8, [x8, #0x38]');
 assert.equal(instructions.get('0x2eba850'),'ldp w8, w9, [x19, #0x80]');assert.equal(instructions.get('0x2eba854'),'add w8, w8, w20');
 assert.equal(instructions.get('0x2eba860'),'b.ge #0x2eba870');assert.equal(instructions.get('0x2eba87c'),'mov w1, wzr');assert.equal(instructions.get('0x2eba2cc'),'str w9, [x19, #0x78]');
 assert.equal(p.advance.exactBoundaryClears,true);assert.equal(p.advance.removalProved,false);
});
test('AddLayer reset is unconditional after clamp and SetLayer, including capped layer10',()=>{
 assert.equal(instructions.get('0x2eba8e8'),'csel w1, w8, w9, gt');assert.equal(instructions.get('0x2eba8f0'),'blr x8');assert.equal(instructions.get('0x2eba8f4'),'str wzr, [x20, #0x80]');
 assert.equal(p.addLayer.refreshesAtMaxLayer,true);assert.equal(p.maxLayers,10);
});
