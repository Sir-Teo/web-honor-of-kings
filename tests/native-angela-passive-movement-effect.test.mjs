import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(fs.readFileSync(new URL('../public/reference/native-combat/angela-passive-movement-effect.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
const ins=new Map(p.sourceCode.flatMap(c=>c.instructions.map(i=>[i.rva,`${i.mnemonic} ${i.operands}`])));
test('movement evidence pins immutable dependencies and exact source bytes',()=>{
 for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(new URL('../'+path,import.meta.url))),h);
 for(const c of Object.values(p.captures))assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 assert.equal(sha(Buffer.from(p.source.program.bytesHex,'hex')),p.source.program.sha256);
});
test('positive percent update and own buff lifecycle remain separate from mark state',()=>{
 assert.deepEqual(p.source.row.functions[0].parameters,[1,200,...Array(17).fill(0)]);
 assert.equal(ins.get('0x430f07c'),'ldr x8, [x9, #0xc78]');assert.equal(ins.get('0x2c2fcb8'),'add w1, w20, w21');assert.equal(ins.get('0x2c2d398'),'str w9, [x19, #0x64]');
 assert.equal(p.separateLifecycle.notSharedWithMark14200,true);assert.equal(p.separateLifecycle.clearContextSourceFlag,true);
});
test('recipient qualification prevents claiming passive HP or observed caster buff',()=>{
 assert.equal(p.recipient.observedActivation,false);assert.equal(p.recipient.ordinaryCasterMappingConditional,true);
 assert.equal(p.criticalRemainingRecipientGap.passiveDamageCombine,142900);assert.equal(p.criticalRemainingRecipientGap.status,'resolved by separate corrected Target1 recipient proof');
});
