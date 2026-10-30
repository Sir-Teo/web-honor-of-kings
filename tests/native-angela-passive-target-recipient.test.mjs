import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(fs.readFileSync(new URL('../public/reference/native-combat/angela-passive-target-recipient.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
const ins=new Map(p.sourceCode.flatMap(c=>c.instructions.map(i=>[i.rva,`${i.mnemonic} ${i.operands}`])));
test('correct Target proof retains exact captures and independently hashed parent/recipient evidence',()=>{
 for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(new URL('../'+path,import.meta.url))),h);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 for(const c of p.sourceCode)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
});
test('registered Target1 is84; source142900 uses candidate dispatcher rather than Self routes',()=>{
 const prop=p.source.nativeSchema.properties.find(x=>x.name==='TargetSkillCombine_1');assert.equal(prop.nativeFieldOffset,0x84);
 assert.equal(p.source.nativeSchema.properties.find(x=>x.name==='SelfSkillCombineID_1_Probability').nativeFieldOffset,0x78);
 assert.equal(p.slotTargets['passive-target-apply-slot'],'0x36e9800');assert.equal(p.slotTargets['passive-target-apply-buff-slot'],'0x2fdb714');
 assert.equal(ins.get('0x36ea058'),'madd x1, x23, x29, x20');assert.equal(ins.get('0x36ea060'),'ldr x8, [x8, #0x310]');
});
test('omitted objId−1 and DCfalse reach owner candidate branch',()=>{
 assert.equal(p.templateDefaults.objId,-1);assert.equal(p.templateDefaults.bFindTargetByRotateBodyBulletByteDc,false);
 assert.equal(ins.get('0x28eab60'),'stp x9, x9, [x19, #0x58]');assert.equal(ins.get('0x28eab90'),'stur xzr, [x19, #0xd5]');
 assert.equal(ins.get('0x36e8ab8'),'ldr x8, [x8, #0x80]');assert.equal(ins.get('0x36e8b50'),'blr x8');assert.equal(p.candidate.actor,'marked target');
});
test('child actor1 becomes final recipient while StatSlot8 is metadata and count copy remains conditional',()=>{
 assert.equal(ins.get('0x36ac160'),'ldr x10, [x9, #0x130]');assert.equal(ins.get('0x36ac1c8'),'ldr x10, [x9, #0x118]');assert.equal(ins.get('0x2aabe30'),'str x8, [x19]');
 assert.equal(p.childAndFinalRecipient.recipient,'marked target');assert.equal(p.layerForwarding.selectedTargetRouteClosed,true);
 assert.equal(ins.get('0x412eed0'),'ldrb w8, [x8, #0x3b5]');assert.equal(ins.get('0x412eed4'),'strb w8, [x19, #0x1a0]');
 assert.ok(p.conditions.length>=3);assert.match(p.limits[0],/No active cast/);
});
