import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-arthur-property-delta.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/arthur-property-delta.json'),proof=JSON.parse(bytes),admission={actualBaseValuePropertyClassAndOwnersResolved:true,activeFunction1DynamicCfg0Resolved:true,validCurrentRoleLevelResolved:true,noParentOrContextOverride:true,noExplicitTotalOverrideOrPostTransform:true,soleConversionKey18Miss:true,healingOverrideF0Absent:true,noInterveningGetterInputMutation:true};
test('activeproperty current/base/delta matches whole original getters and guarded current snapshots',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ARTHUR_PROPERTY_DELTA_SOURCE.sha256);assert.equal(proof.emulation.getterOutputStubs,0);
 for(const f of proof.emulation.fixtures){const r=api.nativeArthurActivePropertyDelta(f.terms,admission);for(const k of['baseValue','currentValue','delta','healingProperty5Delta'])assert.equal(r[k],f[k],JSON.stringify(f));assert.equal(r.propertyMutated,false);}
 const hp=proof.emulation.fixtures.find(f=>f.snapshot&&f.terms.propertyId===5);assert.deepEqual([hp.terms.level,hp.baseValue,hp.currentValue,hp.delta],[15,8064,8224,160]);assert.equal(hp.baseValue,proof.baseMeaning.sourceHeroLevelBaseline);assert.notEqual(hp.baseValue,hp.terms.base48);
 const speed=proof.emulation.fixtures.find(f=>f.snapshot&&f.terms.propertyId===15);assert.deepEqual([speed.baseValue,speed.currentValue,speed.delta],[3850,5062,1212]);
});
test('requires source-bound callback/level/override branch and integer terms',()=>{
 const t=proof.emulation.fixtures[0].terms;for(const k of Object.keys(admission))assert.throws(()=>api.nativeArthurActivePropertyDelta(t,{...admission,[k]:false}),RangeError);
 assert.throws(()=>api.nativeArthurActivePropertyDelta({...t,propertyId:18},admission),RangeError);assert.throws(()=>api.nativeArthurActivePropertyDelta({...t,level:0},admission),RangeError);assert.throws(()=>api.nativeArthurActivePropertyDelta({...t,flat58:.5},admission),RangeError);
});
