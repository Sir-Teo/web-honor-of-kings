import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';
const p=JSON.parse(await readFile('public/reference/native-entities/jungle-startup-vtable-audit.json'));
test('ctor-installed virtual offsets are explicit and old base substitute is not promoted',()=>{
 assert.equal(p.constructorInstalledVtable,'0x48bedd8');assert.deepEqual(p.slots.map(s=>[s.offset,s.targetRva]),[['0xc8','0x36b7904'],['0xd8','0x36b8a74'],['0xe0','0x36b6e8c'],['0xe8','0x36b80d4']]);assert.equal(p.priorFixture.equivalenceAdmitted,false);assert.notEqual(p.priorFixture.suppliedVirtualD8,p.priorFixture.actualCtorVirtualD8);
});
test('original immutable prior proof remains exact and audit source bytes remain pinned',async()=>{
 assert.equal(createHash('sha256').update(await readFile('public'+p.supersedes.url)).digest('hex'),p.supersedes.sha256);for(const s of p.source)assert.equal(createHash('sha256').update(Buffer.from(s.bytesHex,'hex')).digest('hex'),s.sha256);
});
