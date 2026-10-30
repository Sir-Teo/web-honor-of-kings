import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * from './src/native-angela-passive';export * from './src/native-angela-passive-profile';export {nativeAngelaPassivePostArmorStage} from './src/native-angela-damage';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('conditional passive profile pins arithmetic, clock, gate and ordering evidence',async()=>{
 assert.equal(m.NATIVE_ANGELA_PASSIVE_PROFILE.ordinaryTargetForwardingEstablished,true);assert.equal(m.NATIVE_ANGELA_PASSIVE_PROFILE.hpRoutingEstablished,false);
 for(const[name,sha]of Object.entries(m.NATIVE_ANGELA_PASSIVE_SOURCE.proofs))assert.equal(createHash('sha256').update(await readFile('public/reference/native-combat/'+name+'.json')).digest('hex'),sha);
 const aux=m.NATIVE_ANGELA_PASSIVE_SOURCE.passiveAuxiliary,row=Buffer.from(aux.rawHex,'hex');assert.equal(row.readInt32LE(0),142900);assert.equal(row[0x15],0);assert.equal(row.readInt32LE(0x38),0);assert.equal(row.readInt32LE(0x3c),0);assert.equal(aux.resultFactor158,10000);
});
test('mark admission starts at1, caps10 and refreshes at the cap; exact3000 clears only layers',()=>{
 let state=m.addNativeAngelaMark();assert.deepEqual(state,{count:1,elapsedMs:0});state=m.advanceNativeAngelaMark(state,2999);assert.equal(state.count,1);state=m.advanceNativeAngelaMark(state,1);assert.deepEqual(state,{count:0,elapsedMs:3000});
 state=m.addNativeAngelaMark(state);assert.deepEqual(state,{count:1,elapsedMs:0});for(let i=0;i<15;i++)state=m.addNativeAngelaMark(state);assert.equal(state.count,10);
 state=m.advanceNativeAngelaMark(state,2999);state=m.addNativeAngelaMark(state);assert.deepEqual(state,{count:10,elapsedMs:0});assert.equal(m.advanceNativeAngelaMark(state,1).count,10);
 assert.throws(()=>m.advanceNativeAngelaMark(state,-1),/Nonnegative/);assert.throws(()=>m.advanceNativeAngelaMark(state,.5),/signed32/);
});
test('passive parameter multiplication precedes AP division and stays separate from active repeat damage',()=>{
 assert.equal(m.nativeAngelaPassiveBaseline(333,3),49);assert.equal(m.nativeAngelaPassiveBaseline(49,10),109);assert.equal(m.nativeAngelaPassiveBaseline(0,1),10);
 for(const ap of[0,1,49,333,2147483647])for(const n of[1,3,10])assert.equal(m.nativeAngelaPassiveBaseline(ap,n),Number(BigInt.asIntN(32,10n*BigInt(n)+BigInt(ap)*200n*BigInt(n)/10000n)));
 assert.equal(m.nativeAngelaPassivePostArmorStage(49),49);assert.throws(()=>m.nativeAngelaPassiveBaseline(0,0),/layer1..10/);
});
test('ordinary S2 absence is admitted without inventing aggregate present-buff semantics',()=>{
 for(const skill of[14210,14220,14230])assert.doesNotThrow(()=>m.requireNativeAngelaMarkProducer(skill,0));
 assert.throws(()=>m.requireNativeAngelaMarkProducer(14220,1),/outside ordinary/);assert.throws(()=>m.requireNativeAngelaMarkProducer(14200,0),/Selected Angela/);
});
