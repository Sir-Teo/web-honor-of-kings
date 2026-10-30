import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-projectiles/angela-s3-lod4-inputs.json'),p=JSON.parse(bytes);const built=await build({entryPoints:['src/native-angela-s3-prepared-mesh.ts'],bundle:true,write:false,platform:'node',format:'esm'});const api=await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`);
test('prepared subset retains exact one-mesh constant source inputs, not simulated lifetime',()=>{
 assert.equal(api.NATIVE_ANGELA_S3_LOD4_INPUT_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));
 const s=p.preparedMeshSubset,i=s.constantInitialInputs;assert.equal(s.geometry.positionNative.length,8);assert.equal(s.geometry.trianglesNative.length,4);assert.equal(s.geometry.meshColors,null);assert.equal(s.geometry.meshNormals,null);
 assert.equal(i.startSize.scalar,11);assert.equal(i.startLifetime.scalar,15);assert.equal(i.startSpeed.scalar,0);assert.equal(i.startRotation.scalar,0);assert.equal(i.size3D,false);assert.equal(i.rotation3D,false);assert.equal(i.maxNumParticles,1);
 assert.equal(s.particleSimulationImplemented,false);assert.equal(s.birthTime,null);assert.equal(s.nativeCurrentParticleCount,null);assert.equal(s.resolvedParticleMatrix,null);
 const main=p.particleRenderers.find(x=>x.sourceParticleIdentity===s.particleIdentity);assert.deepEqual(main.enabledModules,['InitialModule','EmissionModule']);assert.equal(main.sourceParticleFields.autoRandomSeed,true);assert.equal(main.sourceParticleFields.moveWithTransform,0);assert.equal(main.sourceParticleFields.scalingMode,2);
 assert.equal(main.modules.EmissionModule.m_Bursts[0].probability,1);assert.equal(main.modules.EmissionModule.m_Bursts[0].countCurve.scalar,1);
});
test('coordinate preparation preserves UV quantization and reverses reflected topology exactly',()=>{
 const a=api.prepareNativeAngelaS3BeamMesh('unity-native',[1,.5,.25,.75]),b=api.prepareNativeAngelaS3BeamMesh('reflected-x',[1,.5,.25,.75]);assert.equal(a.positions.length,24);assert.equal(a.indices.length,12);assert.deepEqual([...a.indices],[0,1,2,0,2,3,4,5,6,4,6,7]);assert.deepEqual([...b.indices],[0,2,1,0,3,2,4,6,5,4,7,6]);
 for(let i=0;i<a.positions.length;i++)assert.equal(b.positions[i],i%3===0?-a.positions[i]:a.positions[i]);assert.deepEqual(b.uv0,a.uv0);assert.ok(a.uv0[0]<0,'source UV quantization is not clamped');
 const cross=(q,idx)=>{const v=n=>Array.from(q.positions.subarray(idx[n]*3,idx[n]*3+3));const[a,b,c]=[v(0),v(1),v(2)],u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);return[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];};
 const na=cross(a,a.indices),nb=cross(b,b.indices);assert.deepEqual(nb,[-na[0],na[1],na[2]]);
 assert.equal(Math.max(...a.positions),Math.fround(.5954007878899574),'size11/hierarchy/AGEscale are not silently applied');assert.equal(a.particleSimulation,false);
});
test('COLOR0 requires explicit prepared input; no missing mesh or active simulation fallback',()=>{
 assert.throws(()=>api.prepareNativeAngelaS3BeamMesh('unity-native'),/prepared RGBA/);assert.throws(()=>api.prepareNativeAngelaS3BeamMesh('unity-native',[1,NaN,0,1]),/prepared RGBA/);assert.throws(()=>api.prepareNativeAngelaS3BeamMesh('guessed',[1,1,1,1]),/coordinate/);
 const x=api.prepareNativeAngelaS3BeamMesh('unity-native',[.123,.456,.789,.111]);assert.equal(x.colors[0],Math.fround(.123));assert.equal(x.colors.length,32);
 assert.equal(p.particleRenderers.length,3);assert.ok(p.missingScriptIdentities.some(x=>x?.startsWith('d4365a58860092e5:')));assert.equal(p.missingBuiltinMesh,'db70df2ea97395d2:10210');assert.ok(p.limits.some(x=>x.includes('not a guessed missing-mesh COLOR'))||p.preparedMeshSubset.geometry.qualification.includes('not a guessed missing-mesh COLOR'));
});
