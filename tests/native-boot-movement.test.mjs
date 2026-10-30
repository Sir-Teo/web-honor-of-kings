import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const r=await build({stdin:{contents:"export * from './src/native-boot-movement'; export * from './src/native-boot-movement-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',target:'es2022'});
const m=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
const fixture=JSON.parse(await readFile('public/reference/native-equipment/boot-selector-arithmetic.json','utf8'));
const e=(itemId,sequence,active=false,pendingRemoval=false,key=String(itemId)+':'+sequence)=>({itemId,sequence,active,pendingRemoval,key});
test('normal group1411 sorting matches retained native insertion-sort/comparator bytes',()=>{
 for(const f of fixture.sortCases){
  const input=f.entries.map((v,i)=>({...v,key:String(i),pendingRemoval:false}));
  const result=m.reconcileNativeBootMovement(input);
  assert.deepEqual(result.entries.map(v=>Number(v.key)),f.expectedOrder,JSON.stringify(f));
  assert.equal(result.selected?.key??null,f.expectedOrder.length?String(f.expectedOrder.at(-1)):null);
  assert.equal(result.entries.filter(v=>v.active).length,input.length?1:0);
 }
});
test('same-combine active preference, unsigned wrap and exact ties do not become highest-amount selection',()=>{
 assert.equal(m.reconcileNativeBootMovement([e(1426,0,true),e(1421,1)]).flatMovementRaw,500);
 const same=m.reconcileNativeBootMovement([e(1426,0,true),e(1426,1,false,false,'new')]);assert.equal(same.selected.key,'1426:0');assert.deepEqual(same.transitions,[]);
 assert.equal(m.reconcileNativeBootMovement([e(1426,4294967295,true),e(1421,0)]).selected.itemId,1426);
 assert.equal(m.nativeNextBootEffectSequence(4294967295),0);
 const ties=m.reconcileNativeBootMovement([e(1421,5,false,false,'first'),e(1426,5,false,false,'second')]);assert.deepEqual(ties.entries.map(v=>v.key),['first','second']);assert.equal(ties.selected.key,'second');
});
test('pending removal disables then erases winner and restores remaining source effect',()=>{
 const result=m.reconcileNativeBootMovement([e(1411,0),e(1426,1),e(1421,2,true,true)]);
 assert.equal(result.selected.itemId,1426);assert.equal(result.flatMovementRaw,700);
 assert.deepEqual(result.transitions,[{key:'1421:2',active:false},{key:'1426:1',active:true}]);
 assert.equal(result.entries.some(v=>v.pendingRemoval),false);
 assert.equal(m.reconcileNativeBootMovement([e(1411,0,true,true)]).flatMovementRaw,0);
});
test('boot flat accumulator precedes equipment percent and normal floor, matching native arithmetic bytes',()=>{
 for(const f of fixture.baselineCases)assert.deepEqual(m.nativeBootMovementBaselineRaw(f.baseRaw,f.flatRaw,f.percentBasis),{subtotalRaw:f.subtotalRaw,afterPercentRaw:f.afterPercentRaw,controllerSpeedRaw:f.controllerSpeedRaw},JSON.stringify(f));
 assert.deepEqual(m.nativeBootMovementBaselineRaw(3850,500,1000),{subtotalRaw:4350,afterPercentRaw:4785,controllerSpeedRaw:4785});
 assert.equal(m.nativeBootMovementBaselineRaw(500,300,-9999).controllerSpeedRaw,1200);
});
test('only exact seven source boots and native buy-price basis are admitted',async()=>{
 assert.deepEqual(Object.keys(m.NATIVE_BOOT_MOVEMENT),['1411','1421','1422','1423','1424','1425','1426']);
 assert.deepEqual(Object.values(m.NATIVE_BOOT_MOVEMENT).map(x=>x.flatMovementRaw),[300,500,500,500,500,500,700]);
 for(const row of Object.values(m.NATIVE_BOOT_MOVEMENT))assert.equal(row.buyPriceRaw,row.id===1411?250:700);
 for(const [path,sha]of Object.entries(m.NATIVE_BOOT_MOVEMENT_PROOF.sourceFiles))assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'),sha,path);
 assert.throws(()=>m.reconcileNativeBootMovement(Array.from({length:33},(_,i)=>e(1411,i))),RangeError);
 assert.throws(()=>m.reconcileNativeBootMovement([e(9999,1)]),RangeError);
 assert.throws(()=>m.reconcileNativeBootMovement([e(1411,-1)]),RangeError);
});
