import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-projectiles/angela-s1-world-geometry.json'),p=JSON.parse(bytes),b=await build({entryPoints:['src/native-angela-s1-world-geometry.ts'],bundle:true,write:false,platform:'node',format:'esm'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const same=(a,b,l)=>{assert.equal(a.length,b.length,l);for(let i=0;i<a.length;i++)assert.ok(a[i]===b[i],`${l}[${i}] ${a[i]} != ${b[i]}`);};
test('prepared ordinary world geometry matches full original native mode1 writer across camera/emitter transforms',()=>{
 assert.equal(api.NATIVE_ANGELA_S1_WORLD_GEOMETRY_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));
 for(const f of p.fixtures){const o=api.prepareNativeAngelaS1WorldGeometry(f.inputs,'unity-native');for(const key of ['head','tail','halfWidth','cameraHead','cameraVelocity','cameraTail','depthCoefficients'])same(o[key],f[key],key);assert.equal(o.depthDot,f.depthDot);assert.equal(o.clipRatio,f.clipRatio);assert.equal(o.halfSizeX,f.halfSizeX);same(o.positions,f.positions.flat(),'positions');same(o.uvs,f.defaultInterleavedUv0.flat(),'uv0');assert.equal(o.particleSimulation,false);assert.equal(o.selectedActiveCameraObserved,false);}
});
test('world reflection applies after native round trips and keeps exact source index topology',()=>{
 const input=p.fixtures[2].inputs,a=api.prepareNativeAngelaS1WorldGeometry(input,'unity-native'),r=api.prepareNativeAngelaS1WorldGeometry(input,'reflected-x');for(let i=0;i<a.positions.length;i++)assert.ok(r.positions[i]===(i%3===0?-a.positions[i]:a.positions[i]));assert.deepEqual([...a.indices],[0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11]);
});
test('different source policy and missing cache/camera inputs are rejected',()=>{
 const i=p.fixtures[1].inputs;for(const change of[{ordinaryBaseViewEqualsEffective:false},{sourceCacheScale154:[2,2,2]}])assert.throws(()=>api.prepareNativeAngelaS1WorldGeometry({...i,...change},'unity-native'));
 const active=api.prepareNativeAngelaS1WorldGeometry({...i,sizeClipCoefficients:[0,0,.01,.01]},'unity-native');assert.ok(active.halfSizeX<.01);
 assert.throws(()=>api.prepareNativeAngelaS1WorldGeometry({...i,worldToCamera:undefined},'unity-native'),/Explicit prepared/);assert.throws(()=>api.prepareNativeAngelaS1WorldGeometry(i),/coordinate/);
});

test('source active clipping changes width only and keeps zero/near/behind camera geometry finite',()=>{
 const fixtures=p.fixtures.slice(8,15),out=fixtures.map(f=>api.prepareNativeAngelaS1WorldGeometry(f.inputs,'unity-native'));
 for(const o of out)assert.ok([...o.positions,...o.tail,...o.halfWidth].every(Number.isFinite));
 assert.ok(out[0].halfSizeX<.025);assert.equal(out[1].halfSizeX,0);assert.equal(out[2].clipRatio,.5);
 for(const o of out)assert.equal(o.cameraTail[0],1.0219961404800415);
 assert.equal(out[4].sourceGuardVisible,true);assert.equal(out[5].sourceGuardVisible,false);assert.equal(out[6].sourceGuardVisible,false);
 assert.ok(out[5].halfWidth.every(x=>x===0));assert.ok(out[6].halfWidth.every(x=>x===0));
});
test('source zero-velocity branch stays finite and preserves native matrix/FMA residuals',()=>{
 for(const f of p.fixtures.filter(x=>x.inputs.velocity.every(v=>v===0))){const o=api.prepareNativeAngelaS1WorldGeometry(f.inputs,'unity-native');assert.equal(f.lengthFactor,0);assert.ok([...o.positions].every(Number.isFinite));same(o.positions,f.positions.flat(),'zero velocity');}
 const i=p.fixtures[0].inputs;assert.throws(()=>api.prepareNativeAngelaS1WorldGeometry({...i,rawParticleGuard3c8:NaN},'unity-native'),/finite raw/);
});
