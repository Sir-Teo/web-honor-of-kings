import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-arthur-optimized-search.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const bytes=await readFile('public/reference/native-combat/arthur-optimized-search.json'),proof=JSON.parse(bytes);
const admission={selectedForceProjectionFailed:true,selectedFlushOptimization16a:true,radius2200NoFieldReferences:true,actualNavReceiverAndEntityMasksResolved:true,sameInitializedFrame0:true,currentFrozenTrigTables:true,allowedFramesEmptyResolved:true,noInterveningProviderMutation:true};
test('matches whole238096c original ordered-search fixtures with explicit provider outputs',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_ARTHUR_OPTIMIZED_SEARCH_SOURCE.sha256);
 for(const f of proof.emulation.fixtures){let calls=0;const r=api.nativeArthurOptimizedDestinationSearch(f,p=>{const n=f.calls[calls++];assert(n);assert.deepEqual(p.trial,n.trial,`${f.mode} ${p.index}`);assert.deepEqual(p.center,n.center);assert.deepEqual([p.includeMask,p.excludedFrameMask,p.secondaryMask],n.masks);assert.equal(p.flags,n.flags);assert.deepEqual(p.excludedFrameKeys,[]);return{status:'resolved',positionRaw:n.providerResult,success:n.providerSuccess};},admission);assert.equal(calls,f.calls.length);assert.equal(r.status,'resolved');assert.equal(r.success,f.success);assert.deepEqual(r.positionRaw,f.result);assert.equal(r.actorPositionCommitted,false);assert.equal(r.groundHeightResolved,false);}
});
test('retains provider boundary, required admissions and complete failure ordering',()=>{
 const input={current:[0,0,0],requested:[1000,0,0]};let calls=0;
 const unsupported=api.nativeArthurOptimizedDestinationSearch(input,()=>{calls++;return{status:'unsupported',reason:'35b5654 geometry not supplied'};},admission);assert.equal(unsupported.status,'unsupported');assert.equal(calls,1);
 const fail=api.nativeArthurOptimizedDestinationSearch(input,p=>({status:'resolved',positionRaw:p.center,success:false}),admission);assert.equal(fail.probes.length,37);assert.deepEqual(fail.positionRaw,input.current);assert.equal(fail.success,false);assert.deepEqual(fail.probes.slice(0,5).map(p=>p.angleDegrees),[0,-10,10,-20,20]);assert.equal(fail.probes[9].radiusRaw,4400);assert.equal(fail.probes[35].radiusRaw,4400);assert.equal(fail.probes[36].radiusRaw,2200);assert.deepEqual(fail.probes[36].center,input.current);
 for(const k of Object.keys(admission))assert.throws(()=>api.nativeArthurOptimizedDestinationSearch(input,()=>{throw Error('not reached');},{...admission,[k]:false}),RangeError);
});

test('all frozen trig table words match guarded native capture hashes',async()=>{
 const source=await readFile('src/native-arthur-search-trig-profile.ts','utf8');const profile=JSON.parse(source.slice(source.indexOf('={')+1).trim().replace(/;$/,''));
 assert.equal(profile.multiplier,proof.capture.constants.angleMultiplier);
 for(const table of proof.capture.constants.trig){const values=profile[table.label];assert.equal(values.length,4096);const buffer=Buffer.alloc(16384);values.forEach((n,i)=>buffer.writeInt32LE(n,i*4));assert.equal(createHash('sha256').update(buffer).digest('hex'),table.sha256);}
});
