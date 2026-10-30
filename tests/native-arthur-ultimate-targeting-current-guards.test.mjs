import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';
const sha=v=>createHash('sha256').update(v).digest('hex');
test('guarded currentorigin/fullF0 supplement pins sourcebytes/PT_LOAD brackets without changing sourceproofs',async()=>{
 const raw=await readFile('public/reference/native-combat/arthur-ultimate-targeting-current-guards.json'),p=JSON.parse(raw);
 assert.equal(sha(raw),'694635ca01a8f4a405081ae69db5691e7f1f3fe9b4a97098f335d17d3726c59c');
 assert.equal(p.entries[0].origin.slot3ActorPointer,'0x0');assert.equal(p.entries[0].origin.slot3ActorGeneration,0);assert.equal(p.entries[1].origin.controllerF0,'0x358ae9c');
 for(const e of p.entries){assert.equal(e.stableUsedBytes,true);assert.equal(e.usedMappingsEqual,true);assert.equal(e.ptLoad.summarySha256,e.summarySha256);for(const part of e.parts){assert.equal(sha(Buffer.from(part.bytesHex,'hex')),part.receipt.sha256);assert.equal(part.receipt.sha256,part.endReceipt.sha256);}}
 for(const d of p.dependencies)assert.equal(sha(await readFile('public'+d.url)),d.sha256);
});
