import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const bytes=await readFile('public/reference/native-projectiles/angela-s1-local-particle.json'),p=JSON.parse(bytes);
const b=await build({entryPoints:['src/native-angela-s1-local-particle.ts'],bundle:true,write:false,platform:'node',format:'esm'}),api=await import(`data:text/javascript;base64,${Buffer.from(b.outputFiles[0].text).toString('base64')}`);
const c={explicitLOD:4,sourceScalarStageUnchanged:true,sourceDefaultEmissionMultipliers:true,sourceShape5ZeroScale:true,sourceSimulationSpaceRaw:0,sourceScalingModeRaw:2,sourceRingBufferModeRaw:0,externalVelocityZero:true,motionOverridesDisabled:true,sourceParticleFlag7e0:false};
const first=dt=>api.prepareNativeAngelaS1FirstLocalParticle({...c,previousSystemTimeSeconds:0,existingParticleCount:0,freshOrdinarySystem:true,nativeDeltaSeconds:dt});
const words=a=>[...new Uint32Array(new Float32Array(a).buffer)];
test('fresh enabled zero-scale native shape and complete initializer match every host output word',()=>{
 assert.equal(api.NATIVE_ANGELA_S1_LOCAL_PARTICLE_PROOF.sha256,createHash('sha256').update(bytes).digest('hex'));
 assert.equal(p.authored.shape.enabled,true);assert.equal(p.authored.shape.type,5);assert.deepEqual(p.authored.shape.m_Scale,{x:0,y:0,z:0});
 for(const x of p.firstUpdateFixtures){const a=first(x.deltaSeconds);assert.deepEqual(words(a.position),words(x.position));assert.deepEqual(words(a.velocity),words(x.velocity));assert.equal(a.normalizedAgePercent,x.normalizedAgePercent);assert.equal(a.size,x.size);assert.equal(a.reciprocalLifetime,x.reciprocalLifetime);assert.equal(a.nativeRetirementAdmitted,false);assert.equal(a.liveParticleObserved,false);}
 for(const f of p.burstFixtures){assert.equal(f.burstCount,1);assert.equal(f.continuousCount,0);assert.deepEqual(f.stateFloat3,[1,0,1]);}
});
test('ordinary source movement and fused age arithmetic match independent ARM64 kernel fixtures',()=>{
 for(const x of p.ordinaryStepFixtures){const state={...first(.016),position:new Float32Array(x.inputPosition),velocity:new Float32Array(x.inputVelocity),normalizedAgePercent:x.inputAgePercent};const r=api.stepNativeAngelaS1LocalParticle({...c,particle:state,nativeDeltaSeconds:x.deltaSeconds});assert.deepEqual(words(r.position),words(x.position));assert.equal(r.normalizedAgePercent,x.normalizedAgePercent);}
 assert.equal(p.ordinaryStepFixtures.at(-1).normalizedAgePercent,Math.fround(100.00000762939453));
});
test('named native getters and current-cache ordering remain distinct from scheduler and retirement',()=>{
 assert.ok(p.namedGetters.some(x=>x.name.endsWith('MainModule::get_simulationSpace_Injected')&&x.callbackRva==='0xacd8e4'));
 assert.ok(p.namedGetters.some(x=>x.name.endsWith('MainModule::get_ringBufferMode_Injected')&&x.callbackRva==='0xaceb94'));
 assert.equal(p.attachment.raw0Uses,'current runtimeState+0x3c cache');assert.equal(p.admitted.retirement,false);assert.equal(p.admitted.emissionScheduler,false);
 for(const x of [...p.code,...p.namedGetters.map(x=>x.code)])assert.equal(createHash('sha256').update(Buffer.from(x.bytesHex,'hex')).digest('hex'),x.sha256);
});
test('incompatible lifecycle, scalar/motion, and native clock inputs are rejected',()=>{
 for(const dt of [0,-.016,.2,NaN,Infinity])assert.throws(()=>first(dt));
 for(const change of [{freshOrdinarySystem:false},{existingParticleCount:1},{sourceShape5ZeroScale:false},{motionOverridesDisabled:false},{sourceSimulationSpaceRaw:1},{sourceParticleFlag7e0:true}])assert.throws(()=>api.prepareNativeAngelaS1FirstLocalParticle({...c,previousSystemTimeSeconds:0,existingParticleCount:0,freshOrdinarySystem:true,nativeDeltaSeconds:.016,...change}));
 const a=first(.1);a.normalizedAgePercent=100.0000076;assert.throws(()=>api.stepNativeAngelaS1LocalParticle({...c,particle:a,nativeDeltaSeconds:.016}));
});
