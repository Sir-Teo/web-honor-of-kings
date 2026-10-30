import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-angela-s23';export * from './src/native-angela-s23-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('selected S2/S3 coefficients reproduce independently retained source fixtures',async()=>{
 const raw=await readFile('public/reference/native-combat/angela-s23-amount.json');assert.equal(createHash('sha256').update(raw).digest('hex'),m.NATIVE_ANGELA_S23_SOURCE.proofSha256);
 const proof=JSON.parse(raw);for(const row of proof.selected)for(const f of row.fixtures)assert.equal(m.nativeAngelaS23Baseline(row.learnedSlot.skillId,f.resolvedNativeGrowthLevel,f.magicAttackSnapshot,1),f.ordinaryBaseline);
 for(const id of[14220,14230])for(const rank of[1,2,3,6])for(const ap of[-2147483648,-333,-1,0,201,333,2147483647]){
  const row=m.NATIVE_ANGELA_S23_PROFILE[id];assert.equal(m.nativeAngelaS23Baseline(id,rank,ap,1),Number(BigInt.asIntN(32,BigInt(row.flat+row.flatGrowth*(rank-1))+BigInt(ap)*BigInt(row.magicCoefficient)/10000n)));
 }
});
test('zero-fade S2/S3 still preserve both native signed32 factor stages',()=>{
 const mulDiv=x=>Number(BigInt.asIntN(32,BigInt(x)*10000n)/10000n);
 for(const id of[14220,14230])for(const amount of[-2147483648,-214749,-333,-1,0,1,101,214749,2147483647])assert.equal(m.nativeAngelaS23PostArmorStage(id,amount),mulDiv(mulDiv(amount)));
 assert.equal(m.nativeAngelaS23PostArmorStage(14220,101),101);assert.equal(m.nativeAngelaS23PostArmorStage(14230,101),101);
});
test('ordinary S23 adapter rejects unlearned, replaced overlay and out-of-range parameter inputs',()=>{
 assert.throws(()=>m.nativeAngelaS23Baseline(14220,0,0,1),/Positive ordinary/);
 assert.throws(()=>m.nativeAngelaS23Baseline(14220,1,0,2),/overlay1/);
 assert.throws(()=>m.nativeAngelaS23Baseline(14230,1,.1,1),/signed32/);
 assert.throws(()=>m.nativeAngelaS23Baseline(14230,2147483647,0,1),/grown flat parameter/);
});
