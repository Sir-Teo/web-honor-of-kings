import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * as THREE from 'three';export{prepareBrowserAngelaS1Cutout,BROWSER_ANGELA_S1_VISUAL_INPUT}from'./src/browser-angela-s1-cutout';export{prepareNativeAngelaS1FirstLocalParticle,stepNativeAngelaS1LocalParticle}from'./src/native-angela-s1-local-particle';export{NativeProjectileVisualLayer}from'./src/native-projectile-visual-layer';export{createNativeAngelaProjectile,advanceNativeAngelaProjectile}from'./src/native-angela-projectile';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{THREE,prepareNativeAngelaS1FirstLocalParticle,stepNativeAngelaS1LocalParticle,prepareBrowserAngelaS1Cutout,BROWSER_ANGELA_S1_VISUAL_INPUT:policy,NativeProjectileVisualLayer,createNativeAngelaProjectile,advanceNativeAngelaProjectile}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const camera=()=>{const c=new THREE.PerspectiveCamera(30,16/9,.3,1000);c.position.set(0,12,-13.3);c.lookAt(0,1,0);c.updateMatrixWorld();return c;};
const conditions={explicitLOD:4,sourceScalarStageUnchanged:true,sourceDefaultEmissionMultipliers:true,sourceShape5ZeroScale:true,sourceSimulationSpaceRaw:0,sourceScalingModeRaw:2,sourceRingBufferModeRaw:0,externalVelocityZero:true,motionOverridesDisabled:true,sourceParticleFlag7e0:false};
const first=dt=>prepareNativeAngelaS1FirstLocalParticle({...conditions,previousSystemTimeSeconds:0,existingParticleCount:0,freshOrdinarySystem:true,nativeDeltaSeconds:dt});
const frame=(c,p={x:0,y:1,z:0},d={x:0,z:1000})=>({worldToCameraNative:c.matrixWorldInverse.clone().multiply(new THREE.Matrix4().makeScale(-1,1,1)).elements,emitterPositionNative:p,emitterForwardNative:d,worldWidthAtFar:2*c.far/c.projectionMatrix.elements[0],farClip:c.far,particle:first(.016)});
test('browser cutout policy binds authored PS offset, speed and size limits and consumes current source local integration',async()=>{
 const bytes=await readFile('public/reference/native-projectiles/angela-s1-particle-stage.json'),proof=JSON.parse(bytes),source=proof.particles.find(p=>p.lod==='_LOD4');
 assert.equal(policy.sourceProof.sha256,createHash('sha256').update(bytes).digest('hex'));
 assert.deepEqual(policy.particleLocalOffset,Object.values(source.transformChain[1].m_LocalPosition));
 const local=await readFile('public/reference/native-projectiles/angela-s1-local-particle.json');assert.equal(policy.localIntegrationProof.sha256,createHash('sha256').update(local).digest('hex'));assert.equal('preparedParticlePosition' in policy,false);assert.equal(policy.authoredStartSpeed,source.authoredStartSpeed);assert.equal(policy.maximumParticleSize,source.rendererFields.m_MaxParticleSize);
 const result=prepareBrowserAngelaS1Cutout(frame(camera(),{x:4,y:1,z:3},{x:1000,z:0}));
 assert.equal(result.positions.length,36);assert.equal(result.indices.length,18);assert.equal(result.uvs.length,24);
 assert.deepEqual(result.head,[Math.fround(Math.fround(first(.016).position[2])+Math.fround(4+policy.particleLocalOffset[2])),1,3]);
 assert.equal(result.requiredSourceObjectToWorld,'identity');assert.equal(result.particleSimulation,false);assert.equal(result.activeNativeLODObserved,false);
});
test('prepared source near/zero/behind camera geometry remains finite rather than throwing or reverting to a square',()=>{
 const base={worldToCameraNative:new THREE.Matrix4().elements,emitterForwardNative:{x:0,z:1},worldWidthAtFar:1000,farClip:1000,particle:first(.016)};
 for(const z of [-.1,0,.1]){
  const result=prepareBrowserAngelaS1Cutout({...base,emitterPositionNative:{x:0,y:0,z:z-policy.particleLocalOffset[2]}});
  assert.ok([...result.positions].every(Number.isFinite));assert.equal(result.positions.length,36);
 }
});
test('live S1 layer uses twelve source vertices per child and releases them outside the fly window',()=>{
 const layer=new NativeProjectileVisualLayer(new THREE.ShaderMaterial(),new THREE.Texture()),c=camera();
 let flights=Array.from({length:5},(_,i)=>({nativeMotion:createNativeAngelaProjectile(i,{x:0,y:0,z:0},{x:0,y:0,z:1000},{x:0,y:0,z:10000})}));
 const position=f=>{const p=f.nativeMotion.positionRaw;return new THREE.Vector3(-p.x/1000,p.y/1000,p.z/1000);};
 layer.sync(flights,c,position,.016);assert.equal(layer.activeCount,0);
 flights=flights.map(f=>({nativeMotion:advanceNativeAngelaProjectile(f.nativeMotion,200).state}));layer.sync(flights,c,position,.016);assert.equal(layer.activeCount,5);
 const meshes=[...layer.group.children];let released=0;
 for(const mesh of meshes){mesh.geometry.addEventListener('dispose',()=>released++);assert.equal(mesh.geometry.getAttribute('position').count,12);assert.equal(mesh.geometry.index.count,18);assert.equal(mesh.geometry.getAttribute('nativeParticleColor').normalized,true);assert.deepEqual([...mesh.geometry.getAttribute('nativeParticleColor').array.slice(0,4)],[204,204,204,155]);assert.equal(mesh.matrix.equals(new THREE.Matrix4()),true);}
 // Keep the same flight identity, as Game does, while replacing its immutable motion state.
 for(const f of flights)f.nativeMotion=advanceNativeAngelaProjectile(f.nativeMotion,66).state;
 layer.sync(flights,c,position,.066);assert.deepEqual(layer.group.children,meshes);
 for(const f of flights)f.nativeMotion=advanceNativeAngelaProjectile(f.nativeMotion,635).state;
 layer.sync(flights,c,position,.1);assert.equal(layer.activeCount,0);assert.equal(released,5);
 layer.dispose();layer.dispose();assert.equal(released,5);
});

test('live local integration includes the first full frame, advances on a stable flight identity, and pauses without rebirth',()=>{
 const layer=new NativeProjectileVisualLayer(new THREE.ShaderMaterial(),new THREE.Texture()),c=camera();
 const f={nativeMotion:advanceNativeAngelaProjectile(createNativeAngelaProjectile(0,{x:0,y:0,z:0},{x:0,y:0,z:1000},{x:0,y:0,z:10000}),200).state};
 const position=()=>new THREE.Vector3(0,1,0);
 layer.sync([f],c,position,0);assert.equal(layer.activeCount,0);
 layer.sync([f],c,position,.016);assert.equal(layer.activeCount,1);
 const source=first(.016),expected=prepareBrowserAngelaS1Cutout({...frame(c),particle:source});
 const mesh=layer.group.children[0];assert.deepEqual([...mesh.geometry.getAttribute('position').array],[...expected.positions]);
 const before=[...mesh.geometry.getAttribute('position').array];
 layer.sync([f],c,position,0);assert.deepEqual([...mesh.geometry.getAttribute('position').array],before);
 layer.sync([f],c,position,.066);
 const stepped=stepNativeAngelaS1LocalParticle({...conditions,particle:source,nativeDeltaSeconds:.066});
 assert.deepEqual([...mesh.geometry.getAttribute('position').array],[...prepareBrowserAngelaS1Cutout({...frame(c),particle:stepped}).positions]);
 assert.notDeepEqual([...mesh.geometry.getAttribute('position').array],before);
 layer.sync([],c,position,0);assert.equal(layer.activeCount,0);
 // A later fresh identity has no old particle age or displacement.
 layer.sync([{...f}],c,position,.016);assert.deepEqual([...layer.group.children[0].geometry.getAttribute('position').array],before);
 for(const dt of [-1,.101,NaN,Infinity])assert.throws(()=>layer.sync([f],c,position,dt));
 layer.dispose();
});
