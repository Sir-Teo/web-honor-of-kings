import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-basic-attack-amount.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const raw=await readFile('public/reference/native-combat/basic-attack-amount.json'),p=JSON.parse(raw),hash=b=>createHash('sha256').update(b).digest('hex');
const guards={originalSourceRecord:true,ordinaryNoSplit:true,noOptionalTermsOrHooks:true,singleUnmodifiedOverlay:true};
test('source basic amount binds exact physical and distinct property36 terms and fresh global435 capture',async()=>{
 assert.equal(hash(raw),m.NATIVE_BASIC_ATTACK_AMOUNT_SOURCE.sha256);for(const d of p.dependencies)assert.equal(hash(await readFile('public'+d.url)),d.sha256);
 assert.equal(p.global435.value,1);assert.equal(p.global435.freshObservedValue,1);assert.equal(p.global435.endpointsStable,true);
 assert.equal(p.context.name,'HurtComponent');assert.equal(p.attackIntensity.propertyId,36);assert.equal(p.attackIntensity.currentEffectiveZeroAdmitted,false);
 for(const row of p.rows){assert.equal(row.parameters[2],10000);assert.equal(row.parameters[9],10000);assert.equal(row.parameters[8],0);assert.equal(row.functionType,0);assert.equal(m.NATIVE_BASIC_ATTACK_AMOUNT_INPUTS[row.combineId].attackIntensityCoefficient,10000);}
 assert.deepEqual(p.heroRows.map(r=>[r.heroId,r.baseAttackIntensity,r.growthAttackIntensity]),[[142,0,0],[166,0,0],[169,0,0]]);
 const captured=p.captures.find(c=>c.name==='global435-row');assert.equal(captured.bytesHex,'b301000001000000');
});
test('complete native normal-calculator fixtures replay both actual flag branches and nonzero intensity',()=>{
 for(const f of p.fixtures)for(const id of[142000,169000]){
  const r=m.nativeOrdinaryBasicAmount(id,{...guards,physicalAttackSnapshot:f.physicalAttackSnapshot,attackIntensitySnapshot:f.payloadD4,hurtComponentAttackIntensityEnabled:f.baseTermEnabled});
  assert.equal(r.rawBeforeModifiers,f.rawBaseline);assert.equal(r.damageCommitted,false);
 }
});
test('amount helper rejects unproved source/overflow domains and never substitutes raw hero stats',()=>{
 const input={...guards,physicalAttackSnapshot:333,attackIntensitySnapshot:25,hurtComponentAttackIntensityEnabled:true};
 assert.equal(m.nativeOrdinaryBasicAmount(142000,input).rawBeforeModifiers,358);
 assert.throws(()=>m.nativeOrdinaryBasicAmount(142100,input),/Only ordinary/);
 assert.throws(()=>m.nativeOrdinaryBasicAmount(142000,{...input,noOptionalTermsOrHooks:false}),/guards/);
 assert.throws(()=>m.nativeOrdinaryBasicAmount(142000,{...input,physicalAttackSnapshot:-1}),/nonnegative/);
 assert.throws(()=>m.nativeOrdinaryBasicAmount(142000,{...input,physicalAttackSnapshot:2147483647}),/Overflow/);
});
