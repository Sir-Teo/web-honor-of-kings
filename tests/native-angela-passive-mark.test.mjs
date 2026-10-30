import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const p=JSON.parse(readFileSync(new URL('../public/reference/native-combat/angela-passive-mark.json',import.meta.url)));
const b=n=>Buffer.from(p.captures[n].bytesHex,'hex'),hash=x=>createHash('sha256').update(x).digest('hex'),base=BigInt(p.context.gameCoreLoadBias),mask=0xffffffffffffffn;
test('mark handler attributes select actual trampoline slot targets instead of adjacent functions',()=>{
 for(const c of Object.values(p.captures)){assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);assert.equal(c.receipt.pid,3236);}
 assert.equal(b('buff-function-0-attribute').readInt32LE(12),28);assert.equal(b('buff-function-1-attribute').readInt32LE(12),29);
 assert.equal((b('addmark-slot').readBigUInt64LE()&mask)-base,0x3716698n);assert.equal((b('triggermark-slot').readBigUInt64LE()&mask)-base,0x3716ca0n);
 for(const r of p.sourceCode)assert.equal(hash(Buffer.from(r.bytesHex,'hex')),r.sha256);
});
test('complete native table129 resident bytes match source digest and exact selected row/action',()=>{
 const resident=Buffer.concat([b('mark-table-resident-0'),b('mark-table-resident-1')]);assert.equal(hash(resident),p.markTable.sha256);assert.equal(resident.readUInt32LE(20),272);assert.equal(resident.readUInt32LE(24),176);
 const row=resident.subarray(p.markTable.selectedByteOffset,p.markTable.selectedByteOffset+272);assert.equal(row.toString('hex'),p.markTable.selectedRawHex);assert.equal(row.readInt32LE(),14200);assert.equal(row[0x20],1);assert.equal(row[0x21],0);assert.equal(row.readInt32LE(0x24),10);assert.equal(row.readInt32LE(0x30),1);assert.equal(row.readInt32LE(0x2c),0);
 const at=Number((row.readBigUInt64LE(0x18)>>40n)&0xffffffn)*4;assert.equal(at,p.markTable.action.dictionaryByteOffset);assert.equal(resident.subarray(at+8,resident.indexOf(0,at+8)).toString(),p.markTable.action.text);
});
test('selected passive AGE branch creates independent142900 hurt and142901 property effect',()=>{
 const [action,hurt]=p.programs;assert.equal(action.key,'e2cae2dc90f89948');assert.equal(hurt.key,'61b7668b53f9f542');for(const q of p.programs)assert.equal(hash(Buffer.from(q.bytesHex,'hex')),q.sourceSha256);
 assert.equal(action.tracks[0].type,'AGE::HitTriggerTick');assert.equal(action.tracks[0].events[0].properties.find(x=>x.name==='TargetSkillCombine_1').value,142900);assert.deepEqual(action.tracks[1].events[0].properties.find(x=>x.name==='buffIds').value,[142901]);
 const rows=p.combineTable.rows;assert.deepEqual(rows['142100'].functions.map(x=>x.type),[1,28,29,-1]);assert.deepEqual(rows['142900'].functions[0].parameters.slice(0,4),[0,10,0,200]);assert.ok(rows['142900'].functions[0].growth.every(x=>x===0));assert.equal(rows['142900'].overlayFadeRate,0);assert.equal(rows['142100'].overlayFadeRate,7000);
 assert.equal(rows['142901'].functions[0].type,6);assert.deepEqual(rows['142901'].functions[0].parameters.slice(0,2),[1,200]);assert.equal(b('property-function-0-attribute').readInt32LE(12),6);assert.equal((b('move-speed-handler-slot').readBigUInt64LE()&mask)-base,0x430f6e8n);
});
test('mark layer forwarding and admission are explicit while downstream multiplier/order remain qualified',()=>{
 const rows=p.sourceCode.flatMap(x=>x.instructions);assert.ok(rows.some(x=>x.rva==='0x2ebb13c'&&x.operands==='w22, w10, wzr, eq'));assert.ok(rows.some(x=>x.rva==='0x2ebac74'&&x.operands==='w22, [x9, #0xcc]'));
 assert.equal(p.upstreamLayerBridge.producerForwardingClosed,false);assert.match(p.upstreamLayerBridge.auditCorrection,/SelfSkillCombine/);assert.match(p.upstreamLayerBridge.conditionalAmount,/10\*n\+trunc/);assert.match(p.observations.sourceOrder,/runtime traversal order stillneedscomplete join/);
 // This distinguishes the rounding boundary once the separate multiplier join is established.
 assert.notEqual(10*2+Math.trunc(49*200*2/10000),2*(10+Math.trunc(49*200/10000)));
});
