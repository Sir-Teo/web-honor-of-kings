import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';
const p=JSON.parse(await readFile('public/reference/native-projectiles/angela-s3-object-matrix-binding.json','utf8'));
test('conditional source owner handoff binds exact ObjectToWorld index0 to actual row30',()=>{
 assert.equal(p.schemaVersion,2);assert.equal(p.builtinRegistry.objectToWorld.name,'unity_ObjectToWorld');assert.equal(p.builtinRegistry.objectToWorld.index,0);assert.equal(p.builtinRegistry.worldToObject.index,1);
 assert.equal(p.admitted.exactNameToCommonReflectionTuple0,true);assert.equal(p.admitted.conditionalProgramInfoHandoff,true);assert.equal(p.admitted.builtinNameToFinalMatrixLocationRow30,true);
 assert.equal(p.admitted.exportedDescriptorOwnerEqualsShaderProgramPlus280,false,'different descriptor objects are not conflated');assert.equal(p.admitted.drawObjectToWorldUpload.activeDrawObserved,false);
 const h=p.conditionalHandoff;assert.equal(h.infoInput.offsetFromSameProgram,'0x280');assert.equal(h.finalInstaller.rva,'0x120faac');assert.equal(h.finalInstaller.actualRowToOutputArgumentBias,'0x10');assert.equal(h.finalInstaller.storeRelativeToOutputArgument,'0x20');assert.equal(h.finalInstaller.actualRowLocationOffset,'0x30');assert.ok(h.offsetCorrection.includes('builtin4'));
 const code=p.code.find(x=>x.name==='actual-object-to-world-installer');assert.ok(code.assembly.includes('120fae0: str w0, [x24, #0x20]'));
 assert.ok(p.code.find(x=>x.name==='linker-input-owner').assembly.includes('11fdf68: add x4, x9, #0x10'));
 assert.equal(p.remainingObligation.activeProgram,null);assert.equal(p.remainingObligation.currentGpuUniform,null);
});
test('retained native instruction fixtures distinguish six indices and biased final location',()=>{
 const f=p.conditionalHandoff.hostFixtures;assert.equal(f.reflection.length,6);
 for(const [i,r]of f.reflection.entries()){assert.equal(r.builtinIndex,i);assert.equal(parseInt(r.primaryInfoOffset),0x20+i*4);assert.equal(parseInt(r.secondaryInfoOffset),0x38+i*4);assert.equal(parseInt(r.auxiliaryInfoOffset),0x50+i*8);assert.equal(r.observedPrimaryInfoValue,11);assert.equal(r.observedSecondaryInfoValue,11);assert.equal(r.observedAuxiliaryInfoValue,0);}
 assert.equal(f.link.callback.driverActiveUniformIndex,11);assert.equal(f.link.observedActualRowValue,91);assert.equal(f.link.actualRowLocationOffset,'0x30');assert.ok(f.authority.includes('synthetic'));
});
test('bounded source ranges preserve exact byte hashes',()=>{
 assert.equal(p.code.length,28);for(const c of p.code){const b=Buffer.from(c.bytesHex,'hex');assert.equal(b.length,c.byteCount);assert.equal(createHash('sha256').update(b).digest('hex'),c.sha256);}
 assert.ok(p.limits[0].includes('conditional'));assert.equal(p.admitted.currentNativeProgramObserved,false);
});
