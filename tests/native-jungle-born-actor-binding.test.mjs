import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-entities/jungle-born-actor-binding.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-jungle-born-actor-binding.ts'],bundle:true,write:false,format:'esm',platform:'node'}),api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const g={actualOriginalBindActorAppendCopyAndGetterMethods:true,actualSuccessfulVectorReserveAndGrowthWhenNeeded:true,actualPreparedUnityHandlesAndValidUnityRoot38Fields:true,actualCanonicalNullRootHandle:true,actualTwoSourceUnityRolesAndNoLaterActorRemap:true,actualSameSnapshotAndNoReentrantMutation:true};
const role=(u,r,uv=true,rv=true)=>({unityObjectId:u,unityGenerationValid:uv,actorRootAt38:{id:r,generationValid:rv}});
test('original actor append, both generation copies and getter agree with the prepared leaf',()=>{
 for(const f of p.fixtures){const roots=f.sourceRootPointers.map(String),unity=['u0',f.duplicateUnityObject?'u0':'u1'],roles=[role(unity[0],roots[0],f.unity0Valid,f.nestedRoot0Valid),role(unity[1],roots[1])];const q=api.nativeJungleBornActorBindingPrepared(roles,g);assert.deepEqual(q.actorRootIds,f.rootGetters.slice(0,2).map(n=>n?String(n):null));assert.deepEqual(q.unityObjectIds,[f.unity0Valid?unity[0]:null,unity[1]]);assert.equal(q.boundRoleCount,f.rootCount);assert.equal(q.literalActor0,q.actorRootIds[0]);assert.equal(q.actionInstalled,false);assert.equal(q.currentNativeBindingObserved,false);}
});
test('duplicate owner roles and null first slot preserve their indexed meaning',()=>{
 const a=role('u','jag');assert.equal(api.nativeJungleBornActorBindingPrepared([a,{unityObjectId:'u',unityGenerationValid:true,actorRootAt38:{generationValid:true,id:'jag'}}],g).literalActor0,'jag');assert.deepEqual(api.nativeJungleBornActorBindingPrepared([a,a],g).actorRootIds,['jag','jag']);
 const stale=role('u0','jag0',true,false),good=role('u1','jag1');const q=api.nativeJungleBornActorBindingPrepared([stale,good],g);assert.deepEqual(q.actorRootIds,[null,'jag1']);assert.equal(q.literalActor0,null);assert.equal(stale.actorRootAt38.generationValid,false);
 assert.equal(p.fixtures[0].allocationsAndCopies[1].prefixCopyBytes,24);assert.deepEqual(p.fixtures.at(-1).allocationsAndCopies,[]);
});
test('unknown linkage, inconsistent shared snapshots and unadmitted callbacks are rejected',()=>{
 assert.throws(()=>api.nativeJungleBornActorBindingPrepared([role('u','a'),role('u','b')],g),RangeError);
 assert.throws(()=>api.nativeJungleBornActorBindingPrepared([role('u','a')],g),RangeError);
 assert.throws(()=>api.nativeJungleBornActorBindingPrepared([role('u0','a'),role('u1','b')],{...g,actualPreparedUnityHandlesAndValidUnityRoot38Fields:false}),RangeError);
});
test('new immutable source proof retains the runtime-vs-prepared boundary',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),api.NATIVE_JUNGLE_BORN_ACTOR_BINDING_SOURCE.sha256);assert.equal(p.fixtureContract.currentNativeBindingObserved,false);assert.equal(p.sourceCells['0x4bd9f18'],'0x40cb6d0');assert.equal(p.sourceCells['0x4bd9fa8'],'0x40cbb50');
});
