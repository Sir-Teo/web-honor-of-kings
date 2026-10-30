import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-hurt-probability.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const raw=await readFile('public/reference/native-combat/basic-attack-hurt-context.json'),p=JSON.parse(raw),hash=b=>createHash('sha256').update(b).digest('hex');
test('source predicate and historical typed Hurt snapshot retain exact proof bindings',async()=>{
 assert.equal(hash(raw),m.NATIVE_HURT_PROBABILITY_SOURCE.sha256);for(const d of p.dependencies)assert.equal(hash(await readFile('public'+d.url)),d.sha256);
 assert.equal(p.snapshot.heroId,142);assert.equal(p.snapshot.actorType,0);assert.equal(p.snapshot.attackIntensityFlagA1,1);assert.equal(p.snapshot.stableUsedEndpoints,true);
 assert.equal(p.snapshot.classGetterRva,'0x2fe4f18');assert.equal(p.snapshot.initEntryRva,'0x2fea444');
 assert.equal(p.admitted.currentPacketObserved,false);assert.equal(p.admitted.finalDamageMathAllHooks,false);
 assert.ok(p.code.find(c=>c.name==='PrimaryHurtCallbackBoundedBody').assembly.some(s=>s==='412de5c: ldr x8, [x8, #0x210]'));
 assert.equal(p.originalRelativeRelocations.find(x=>x.slotRva==='0x4b2ab70').targetRva,'0x3595004');
});
test('unchanged native predicate fixtures preserve strict boundary, wrapped addition and zero-rate behavior',()=>{
 for(const f of p.probability.fixtures)assert.equal(m.nativeHurtProbabilityCancelled(f.property22Total,f.resolvedHookBonus,f.randomReturnedU16),f.cancelled);
 assert.equal(m.nativeHurtProbabilityCancelled(5000,0,4999),true);assert.equal(m.nativeHurtProbabilityCancelled(5000,0,5000),false);
 assert.equal(m.nativeHurtProbabilityCancelled(0,0,0),false);assert.equal(m.nativeHurtProbabilityCancelled(2147483647,1,0),false);
 assert.throws(()=>m.nativeHurtProbabilityCancelled(0,0,65536),/unsigned16/);assert.throws(()=>m.nativeHurtProbabilityCancelled(.5,0,0),/Signed32/);
});
