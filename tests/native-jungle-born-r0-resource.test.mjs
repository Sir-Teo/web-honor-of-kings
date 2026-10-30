import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-r0-resource.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-r0-resource.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualSelected50028NameAndOriginalCacheResolver:true,actualDictionaryProviderNoLoadBranchAndHash:true,actualTypedSnapshotAndNoInterveningMutation:true},state={cacheBucketFound:true,resourceGenerationValid:true,literalTemplateCompatible:true};
test('whole original cache resolver/hash/provider/map returns selected generation-valid R0 resource',()=>{
 assert.deepEqual(p.fixtures[0].outHandle,[0x21a000,253]);assert.equal(p.fixtures[0].unsupportedLoaderReached,false);assert.equal(p.contract.calleeStubs,0);
 const r=api.nativeJungleBornR0ResourcePrepared(state,g);assert.equal(r.kind,'prepared-r0');assert.equal(r.profile.durationMs,500);assert.equal(r.actionInstalled,false);assert.equal(r.runtimeBindStillRequired,true);assert.equal(r.firstTickDelivered,false);
});
test('missing and stale cache values require native loader/reload rather than fabricated activation',()=>{
 assert.equal(p.fixtures[1].unsupportedLoaderReached,true);assert.equal(p.fixtures[2].unsupportedLoaderReached,true);
 assert.equal(api.nativeJungleBornR0ResourcePrepared({...state,cacheBucketFound:false},g).kind,'requires-resource-loader');assert.equal(api.nativeJungleBornR0ResourcePrepared({...state,resourceGenerationValid:false},g).kind,'requires-resource-reload');
 assert.throws(()=>api.nativeJungleBornR0ResourcePrepared({...state,literalTemplateCompatible:false},g),RangeError);assert.throws(()=>api.nativeJungleBornR0ResourcePrepared(state,{...g,actualDictionaryProviderNoLoadBranchAndHash:false}),RangeError);
});
test('current256B event node matches literal Self900032, no property references, and distinct runtime/template class identities',()=>{
 const x=p.selected.properties,q=api.NATIVE_JUNGLE_BORN_R0_RESOURCE_PROFILE;assert.deepEqual(q.event.selfIds,x.selfIds);assert.deepEqual(q.event.probabilities,x.probabilities);assert.deepEqual(q.event.targetIds,x.targetIds);assert.equal(q.event.targetId,x.targetId);assert.equal(q.event.objId,x.objId);assert.equal(q.event.triggerId,x.triggerId);assert.equal(q.event.useBuffLayer,x.useBuffLayer);assert.equal(x.referenceBitsHex,'0000000000000000');assert.equal(q.runtimeClassHash,p.selected.runtimeEventHash);assert.notEqual(q.runtimeClassHash,q.registeredTemplateClassHash);assert.equal(q.runtimeClassSize,344);assert.equal(p.selected.unityOwnerLinkCurrentObserved,true);assert.equal(p.selected.activeActionCurrentObserved,false);
});
test('packed dictionary ID is resolved before cache bucketing and new immutable proof is bound',()=>{
 const id=BigInt(p.selected.packedName),hash=BigInt(p.selected.hash);assert.notEqual(id,hash);assert.equal(Number(id&0xffffffffn),0xee4c03c1);assert.equal(Number(id>>38n),327860);assert.equal(Number(hash&0xffffffffn)&2047,926);assert.equal(p.selected.entry,252);assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_R0_RESOURCE_SOURCE.sha256);
});
