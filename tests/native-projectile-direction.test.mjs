import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({entryPoints:['src/native-projectile-direction.ts'],bundle:true,write:false,format:'esm',platform:'node'}),m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const point=a=>({x:a[0],y:a[1],z:a[2]});
test('projectile preparation and per-step subtraction replay exact native isolated fixtures',async()=>{
 const raw=await readFile('public/reference/native-combat/angela-s1-direction.json');assert.equal(createHash('sha256').update(raw).digest('hex'),m.NATIVE_PROJECTILE_DIRECTION_SOURCE.proofSha256);
 for(const f of JSON.parse(raw).isolatedNativeFixtures){
  const p=point(f.enterPosition),target=point(f.targetMinusEnterPosition.map((n,i)=>(n+f.enterPosition[i])|0));
  const prepared=m.nativePrepareProjectileDestination(p,target,f.velocity,f.eventLength);
  assert.deepEqual(Object.values(prepared.normal),f.nativeNormalize1000);
  assert.deepEqual(Object.values(prepared.destination),f.nativeDestinationBeforeNavHeight);
  assert.deepEqual(Object.values(m.nativeProjectileDirectionToStoredDestination(prepared.destination,point(f.laterCurrentPosition))),f.nativeLaterDirection);
 }
});
test('prepared destination snapshots target, permits explicit height and recomputes a reversed direction past surrogate',()=>{
 const p={x:10000,y:1000,z:-10000},t={x:10000,y:0,z:0};
 const ordinary=m.nativePrepareProjectileDestination(p,t,13000,658);assert.deepEqual(ordinary.destination,{x:10000,y:1000,z:8544000});
 t.z=999;assert.equal(ordinary.targetSnapshot.z,0);assert.equal(ordinary.destination.z,8544000);
 assert.equal(m.nativePrepareProjectileDestination(p,t,13000,658,200).destination.y,200);
 assert.equal(m.nativeProjectileDirectionToStoredDestination(ordinary.destination,{...ordinary.destination,z:8545000}).z,-1000);
 assert.throws(()=>m.nativeProjectileNormalize1000({x:2147483647,y:0,z:2147483647}),/norm outside/);
});
