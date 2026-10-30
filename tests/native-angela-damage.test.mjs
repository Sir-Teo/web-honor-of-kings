import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-angela-damage';export * from './src/native-angela-damage-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const base='public/reference/native-combat/',amount=JSON.parse(await readFile(base+'angela-s1-amount.json','utf8')),repeat=JSON.parse(await readFile(base+'angela-s1-repeat.json','utf8'));
test('S1 arithmetic profile is bound to original amount, growth, repeat, lifecycle and HP unit evidence',async()=>{
 for(const[name,sha]of Object.entries(m.NATIVE_ANGELA_S1_DAMAGE_SOURCE.proofs))assert.equal(createHash('sha256').update(await readFile(base+name+'.json')).digest('hex'),sha);
 const params=amount.selectedHitRecord.rawFunctionRecord.astSkillFuncParam_bytes.elements,groups=amount.selectedHitRecord.rawFunctionRecord.astSkillFuncGroup_bytes.elements;
 assert.equal(m.NATIVE_ANGELA_S1_DAMAGE_PROFILE.flat,params[1].iParam);assert.equal(m.NATIVE_ANGELA_S1_DAMAGE_PROFILE.flatGrowth,groups[1].iParam);assert.equal(m.NATIVE_ANGELA_S1_DAMAGE_PROFILE.magicCoefficient,params[3].iParam);
 const r=repeat.ranges.find(r=>r.start==='0x2fda12c').instructions;assert.ok(r.some(i=>i.rva==='0x2fda16c'&&i.mnemonic==='mul'&&i.operands==='w8, w8, w23'));assert.ok(r.some(i=>i.rva==='0x2fda180'&&i.mnemonic==='mul'&&i.operands==='w8, w8, w10'));
});
test('ordinary learned rank/AP amount reproduces source fixtures and independent signed64 stat division',()=>{
 for(const f of amount.formula.examples)assert.equal(m.nativeAngelaS1Baseline(f.resolvedNativeGrowthLevel,f.magicAttackSnapshot),f.baselineAmount);
 for(const rank of[1,2,6])for(const ap of[-2147483648,-10001,-333,-1,0,1,333,10001,2147483647]){
  const expected=Number(BigInt.asIntN(32,280n+56n*BigInt(rank-1)+BigInt(ap)*3000n/10000n));assert.equal(m.nativeAngelaS1Baseline(rank,ap),expected);
 }
 for(const rank of[0,7,1.5])assert.throws(()=>m.nativeAngelaS1Baseline(rank,0),/rank1..6/);assert.throws(()=>m.nativeAngelaS1Baseline(1,.1),/signed32/);
});
test('post-armor repeat factor keeps two native signed32 multiplication/truncation stages',()=>{
 for(const f of repeat.stageFixtures)assert.equal(m.nativeAngelaS1RepeatStage(f.inputCount,f.payload154),f.resultCount);
 const mulDiv=(x,b)=>Number(BigInt.asIntN(32,BigInt(x)*BigInt(b))/10000n);
 for(const x of[-2147483648,-214749,-10001,-333,-1,0,1,333,10001,214749,2147483647])for(const factor of[10000,3000])assert.equal(m.nativeAngelaS1RepeatStage(x,factor),mulDiv(mulDiv(x,10000),factor));
 assert.equal(m.nativeAngelaS1RepeatStage(101,3000),30);assert.notEqual(m.nativeAngelaS1RepeatStage(101,3000),101*.3);
 assert.throws(()=>m.nativeAngelaS1RepeatStage(280,5000),/full\/repeat/);assert.throws(()=>m.nativeAngelaS1RepeatStage(280.5,10000),/signed32/);
});
