import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-projectile-spawn.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const point=values=>({x:values[0],y:values[1],z:values[2]});
test('conditional projectile spawn reproduces25 original ARM64 fixture bases/positions/display locals',async()=>{
 const raw=await readFile('public/reference/native-combat/angela-s1-spawn-space.json');assert.equal(createHash('sha256').update(raw).digest('hex'),m.NATIVE_PROJECTILE_SPAWN_SOURCE.proofSha256);
 const proof=JSON.parse(raw);assert.equal(proof.nativeEmulation.fixtures.length,25);assert.equal(proof.ordinaryBranch.childContextApplicabilityClosed,false);
 assert.equal(createHash('sha256').update(await readFile('public/reference/native-combat/angela-s1-spawn-context.json')).digest('hex'),m.NATIVE_PROJECTILE_SPAWN_SOURCE.freshContextProofSha256);
 assert.equal(m.NATIVE_PROJECTILE_SPAWN_SOURCE.standardFreshChildContextAdmitted,true);assert.equal(m.NATIVE_PROJECTILE_SPAWN_SOURCE.activeCastContextObserved,false);
 for(const f of proof.nativeEmulation.fixtures){
  const actual=m.nativeOrdinarySpawnRaw(point(f.parentPosition),point(f.parentForward),point(f.localTranslation),false);
  assert.deepEqual(Object.values(actual.right),f.right);assert.deepEqual(Object.values(actual.position),f.nativePosition);assert.deepEqual(Object.values(actual.displayLocal),f.mappedUnityLocalPosition);
 }
});
test('spawn consumes raw quantized forward without renormalizing and requires explicit ordinary branch',()=>{
 const p=point([-53780,0,-53860]),f=point([716,0,698]),t=point([0,1000,-2000]);
 assert.deepEqual(m.nativeOrdinarySpawnRaw(p,f,t,false).position,point([-55212,1000,-55256]));
 assert.throws(()=>m.nativeOrdinarySpawnRaw(p,f,t,true),/override disabled/);
 assert.throws(()=>m.nativeOrdinarySpawnRaw(p,{...f,x:.5},t,false),/Signed32/);
});
