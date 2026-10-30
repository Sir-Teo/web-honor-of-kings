import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const p=JSON.parse(read('../public/reference/native-combat/skill-actor-roles.json'));
test('installed recipient controller and HurtComponent have the same owner actor',()=>{
 assert.equal(p.conclusion.ssfActorOffset0Role,'damage recipient/victim');
 assert.equal(p.installedBindings.controllerOwner,p.context.hostActorPointer);
 assert.equal(p.installedBindings.hurtOwner,p.context.hostActorPointer);
 assert.equal(p.installedBindings.controllerVirtual210,'0x35a49a0');
 assert.equal(p.installedBindings.hurtVirtualE0,'0x2febb14');
 const cap=n=>Buffer.from(p.captures[n].bytesHex,'hex');
 const canon=n=>n&0xffffffffffffffn;
 assert.equal(canon(cap('role-host-controller-object').readBigUInt64LE(0x10)),BigInt(p.context.hostActorPointer));
 assert.equal(canon(cap('role-host-hurt-object').readBigUInt64LE(0x10)),BigInt(p.context.hostActorPointer));
 assert.equal(cap('role-controller-class-name').toString(),'HeroControler');
 assert.equal(cap('role-hurt-class-name').toString(),'HurtComponent');
});
test('recipient native route reaches own HP read-modify-write',()=>{
 const asm=[...p.code,...p.runtimeCode].flatMap(c=>c.assembly).join('\n');
 assert.match(asm,/412de4c: ldr x0, \[x10, #0x158\]/);
 assert.match(asm,/412de5c: ldr x8, \[x8, #0x210\]/);
 assert.match(asm,/35950c0: ldr x0, \[x8, #0x1a0\]/);
 assert.match(asm,/35950e4: ldr x8, \[x8, #0xe0\]/);
 assert.match(asm,/359632c: add w1, w0, w20/);
 assert.match(asm,/359634c: ldr x6, \[x8, #0x6a0\]/);
});
test('all captures and reused consumer proofs retain exact hashes',()=>{
 for(const c of Object.values(p.captures))assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.receipt.sha256);
 for(const c of [...p.code,...p.runtimeCode])assert.equal(hash(Buffer.from(c.bytesHex,'hex')),c.sha256);
 for(const r of p.priorProofs)assert.equal(hash(read('..'+r.url.replace('/reference/','/public/reference/'))),r.sha256);
});
