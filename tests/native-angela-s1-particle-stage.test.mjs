import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{createHash}from'node:crypto';import{build}from'esbuild';
const raw=fs.readFileSync('public/reference/native-projectiles/angela-s1-particle-stage.json'),p=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex');const out=await build({entryPoints:['src/native-angela-s1-particle-stage.ts'],bundle:true,write:false,platform:'node',format:'esm'}),m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
test('all five base fly source records and unit defaults stay bound',()=>{
 assert.equal(sha(raw),m.NATIVE_ANGELA_S1_PARTICLE_STAGE.proofSha256);for(const[path,h]of Object.entries(p.dependencies))assert.equal(sha(fs.readFileSync(path)),h,path);for(const c of p.code)assert.equal(sha(Buffer.from(c.bytesHex,'hex')),c.sha256);
 assert.equal(p.branches.length,5);for(const b of p.branches){assert.equal(b.baseAdmitted,true);assert.equal(b.omittedScaling,true);assert.equal(b.omittedRootScale,true);assert.equal(b.event.startMs,200);assert.equal(b.event.durationMs,700);}
 assert.deepEqual(p.defaults.scaling,[1,1,1]);assert.deepEqual(p.defaults.rootScale,[1,1,1]);assert.equal(p.defaults.computedInfoScale,1);
});
test('fresh stage retains authored size, lifetime, speed and explicit initial packed color',()=>{
 for(const q of p.particles){const r=m.nativeAngelaS1FreshParticleInitialInputs(q.lod,q.particlePathId);assert.equal(r.startSize,q.freshStage.startSize);assert.equal(r.startLifetime,q.freshStage.startLifetime);assert.equal(r.startSpeed,q.freshStage.startSpeed);assert.deepEqual(r.localScale,q.freshStage.particleLocalScale);assert.deepEqual(r.conditionalPackedInitialColor,q.conditionalPackedInitialColor);assert.equal(r.finalParticleOrDrawState,false);assert.equal(r.finalBillboardSizeProved,false);}
 const lod4=p.particles.find(x=>x.lod==='_LOD4');assert.equal(lod4.freshStage.startSize,Math.fround(.85));assert.deepEqual(lod4.conditionalPackedInitialColor,[204,204,204,155]);assert.throws(()=>m.nativeAngelaS1FreshParticleInitialInputs('_LOD4','unknown'),RangeError);
});
test('source unit hierarchy and conditional selector0 cache add no hidden scale',()=>{
 for(const q of p.particles){for(const t of q.transformChain)assert.deepEqual(t.m_LocalScale,{x:1,y:1,z:1});assert.equal(q.scalingMode,2);assert.equal(q.moveWithTransform,0);assert.deepEqual(q.conditionalTransformCache.cachedLossyScale148,[1,1,1]);assert.deepEqual(q.conditionalTransformCache.cachedParticleScale154,[1,1,1]);assert.equal(q.conditionalTransformCache.effectiveTransformSelector,0);}
 assert.equal(p.conclusion.activeLodObserved,false);assert.equal(p.conclusion.finalBirthOrCurrentParticleProved,false);assert.equal(p.conclusion.finalBillboardSizeProved,false);
});
