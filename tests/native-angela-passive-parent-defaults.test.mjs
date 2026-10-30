import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const proof=JSON.parse(await readFile('public/reference/native-combat/angela-passive-parent-defaults.json'));
test('exact Tick template constructor supplies omitted objId minus1 and RotateBodyBullet false independently of targetId0',()=>{
 assert.equal(proof.source.templateClass,'AGETemplate::HitTriggerTick');assert.equal(proof.source.templateTypeHash,'0x3dfa02a');assert.equal(proof.tickTemplateDefaults.objId,-1);assert.equal(proof.tickTemplateDefaults.targetId,0);assert.equal(proof.tickTemplateDefaults.bFindTargetByRotateBodyBullet,false);assert.equal(proof.tickTemplateDefaults.TargetSkillCombine1,142900);
 const properties=proof.source.properties;assert.equal(properties.find(p=>p.name==='targetId').value,0);assert.ok(!properties.some(p=>p.name==='objId'||p.name==='bFindTargetByRotateBodyBullet'));
 const ctor=proof.code.find(c=>c.name==='tick-template-constructor').assembly.join('\n');assert.match(ctor,/28eab40: mov x9, #-1/);assert.match(ctor,/28eab60: stp x9, x9, \[x19, #0x58\]/);assert.match(ctor,/28eab90: stur xzr, \[x19, #0xd5\]/);assert.match(ctor,/28eab78: strb w8, \[x19, #0xdd\]/);
});
test('fresh SkillUseContext uses actual typed constructor and NULL-owner reset rather than the adjacent execution-context constructor',()=>{
 assert.match(proof.freshSkillUseContext.factory,/49fcab0=2f90dd8/);assert.match(proof.freshSkillUseContext.excludedAdjacentConstructor,/49fcac0/);assert.match(proof.freshSkillUseContext.reset,/NULLowner selectsvirtual28/);assert.equal(proof.freshSkillUseContext.type5c,0);assert.equal(proof.freshSkillUseContext.customActorMapCount16c,0);
 const reset=proof.code.find(c=>c.name==='skilluse-reset-full').assembly.join('\n');assert.match(reset,/2f905f0: str xzr, \[x19, #0x58\]/);assert.match(reset,/2f90804: add x0, x19, #0x150/);
 const clear=proof.code.find(c=>c.name==='skilluse-reset-custom-map-clear').assembly.join('\n');assert.match(clear,/2c62cb0: str wzr, \[x19, #0x1c\]/);
 const copy=proof.code.find(c=>c.name==='skilluse-type-copy').assembly.join('\n');assert.match(copy,/ldr w9, \[x9, #0x5c\]/);assert.match(copy,/str w9, \[x0, #0x110\]/);
});
test('native type0 jump selects two-actor construction while zero custom-map count skips post-start actor remaps',()=>{
 assert.equal(proof.parentActorArray.selectedType,0);assert.equal(proof.parentActorArray.switchTargets[0],'0x2d29540');assert.equal(proof.parentActorArray.switchTargets.length,7);assert.equal(proof.parentActorArray.switchJumpTableHex,'00002b2f560a0a');
 const branch=proof.code.find(c=>c.name==='commonstart-type-switch').assembly.join('\n');assert.match(branch,/2d29560: mov w23, #1/);
 const list=proof.code.find(c=>c.name==='parent-actor-list').assembly.join('\n');assert.match(list,/2d2b230: tbz w3, #0, #0x2d2b264/);assert.match(list,/2d2b24c: add x1, x8, #0x2b0/);assert.match(list,/2d2b25c: add x20, x8, #0x118/);
 const remap=proof.code.find(c=>c.name==='poststart-remap-gate').assembly.join('\n');assert.match(remap,/2d2a170: ldr w10, \[x9, #0x16c\]/);assert.match(remap,/2d2a174: cbz w10, #0x2d2a320/);
 assert.ok(proof.limits.some(limit=>limit.includes('actualTarget1')||limit.includes('ActualTarget1')));assert.ok(proof.findings.some(f=>f.includes('wrong SELF-as-Target1')));
});
