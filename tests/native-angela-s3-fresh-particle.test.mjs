import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const bytes = await readFile('public/reference/native-projectiles/angela-s3-fresh-particle.json');
const proof = JSON.parse(bytes);
const transform = JSON.parse(await readFile('public/reference/native-projectiles/angela-s3-particle-transform.json'));
const emitter = transform.conditionalTransformCache.fixtures[1];
const bundle = await build({entryPoints:['src/native-angela-s3-fresh-particle.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const {prepareNativeAngelaS3FreshParticle: prepare} = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const input = {
 freshSystem:true,existingParticleCount:0,inheritedInitialOverrides:false,defaultEmissionMultipliers:true,ordinaryEmissionPath:true,
 previousTimeSeconds:0,currentTimeSeconds:.016,cachedMatrix3c:emitter.cachedMatrix3cColumnMajor,
 cachedWorldQuaternion7c:emitter.cachedWorldQuaternion7c,cachedParticleScale154:emitter.cachedParticleScale154,
};
test('conditional first emission composes source initial channels, packed bytes and independently emulated instance',()=>{
 const out = prepare(input,'unity-native'), fixture = proof.initialInstallFixtures[0];
 assert.equal(out.proof.sha256,createHash('sha256').update(bytes).digest('hex'));
 assert.equal(out.conditionalFirstBurstCount,1);assert.equal(out.startSize,fixture.initialSize);assert.equal(out.startLifetime,24);
 assert.equal(out.reciprocalLifetime,fixture.reciprocalLifetime);assert.deepEqual(out.position,fixture.initialPosition);assert.deepEqual(fixture.initialDirectionChannels68_88_a8,[0,0,1]);
 assert.deepEqual([...out.rgbaBytes],fixture.rgbaBytes);assert.deepEqual([...out.matrix],emitter.conditionalInstanceMatrixColumnMajor);
 assert.equal(out.ordinaryUpdateEndStateAdmitted,false);assert.equal(out.liveParticleObserved,false);assert.equal(out.pooledReuseAdmitted,false);
});
test('source burst fixtures separate first-positive interval from zero and subsequent intervals',()=>{
 assert.deepEqual(proof.burstFixtures.map(x=>x.burstCount),[0,1,0,1,1]);
 assert.equal(prepare({...input,currentTimeSeconds:0},'unity-native'),null);
 assert.equal(prepare({...input,currentTimeSeconds:1e-8},'unity-native').conditionalFirstBurstCount,1);
 assert.equal(prepare({...input,currentTimeSeconds:10},'unity-native').conditionalFirstBurstCount,1);
 assert.throws(()=>prepare({...input,previousTimeSeconds:.016,currentTimeSeconds:.032},'unity-native'),/fresh ordinary/);
});
test('reuse, inherited overrides, wrong branch and unsupported clock/cache inputs cannot be silently admitted',()=>{
 for (const change of [{freshSystem:false},{existingParticleCount:1},{inheritedInitialOverrides:true},{defaultEmissionMultipliers:false},{ordinaryEmissionPath:false}]) assert.throws(()=>prepare({...input,...change},'unity-native'),/fresh ordinary/);
 for (const currentTimeSeconds of [-1,Infinity,NaN,11]) assert.throws(()=>prepare({...input,currentTimeSeconds},'unity-native'),/interval/);
 assert.throws(()=>prepare({...input,cachedMatrix3c:undefined},'unity-native'),/Explicit/);
 assert.throws(()=>prepare(input),/coordinate/);
});
test('source evidence retains nonwhite emission multiplier and translated-position counterexamples',()=>{
 assert.notDeepEqual(proof.initialInstallFixtures[1].rgbaBytes,proof.initialInstallFixtures[0].rgbaBytes);
 assert.deepEqual(proof.initialInstallFixtures[2].initialPosition,[2,3,4]);
 assert.equal(proof.ordinaryBirth.initializerRva,'0x15b20ac');assert.equal(proof.ordinaryBirth.differentFromBatchInitializer,'0x15a3b1c');
 assert.equal(proof.admitted.ordinaryUpdateEndState,false);assert.equal(proof.admitted.liveParticle,false);
 const native=prepare(input,'unity-native'),reflected=prepare(input,'reflected-x');
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)assert.ok(reflected.matrix[j*4+i]===(i===0?-1:1)*(j===0?-1:1)*native.matrix[j*4+i]);
});
