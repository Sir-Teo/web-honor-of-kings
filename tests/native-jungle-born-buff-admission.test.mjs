import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-buff-admission.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-buff-admission.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualTargetListAndEmptyOriginatorFilter:true,actual900032Rule3MaxOneNoDisableStop:true,noReentrantCallbacks:true};
const model=c=>({combineId:c.combineId,contextGenerationValid:c.generationValid!==false,actionHandleValid:c.actionValid!==false,actionEnded:c.actionEnded231===true,alreadyStopped:c.stopped76===true,overlayCount:1});
test('independent900032 helper matches original actual-row rule3/max1 fixtures',()=>{
 for(const f of p.fixtures){const r=api.nativeJungleBornBuffReadmissionPrepared(f.contexts.map(model),g);assert.equal(r.admitted,f.admitted);assert.equal(r.incomingOverlay,f.incomingOverlay);assert.deepEqual(r.stopIndicesInSourceOrder,f.events.filter(e=>e.operation==='stopOld').map(e=>e.index));assert.equal(r.forcesImmediateLeave,false);}
});
test('target-owned samecombine requests are not permanently deduplicated or separated by caster',()=>{
 const active=model({combineId:900032}),first=api.nativeJungleBornBuffReadmissionPrepared([active],g);assert.deepEqual(first.stopIndicesInSourceOrder,[0]);assert.equal(first.admitted,true);
 const afterStop={...active,actionHandleValid:false,alreadyStopped:true};assert.deepEqual(api.nativeJungleBornBuffReadmissionPrepared([afterStop],g).stopIndicesInSourceOrder,[]);assert.equal(api.nativeJungleBornBuffReadmissionPrepared([],g).admitted,true);
});
test('actual list/receiver assumptions and source row remain explicit',()=>{
 assert.throws(()=>api.nativeJungleBornBuffReadmissionPrepared([],{...g,actualTargetListAndEmptyOriginatorFilter:false}),RangeError);assert.equal(p.row900032.bOverlayRule,3);assert.equal(p.row900032.bAgeImmeStop,0);assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_BUFF_ADMISSION_SOURCE.sha256);
});
