import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as THREE from 'three';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/native-hero-body-material.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const policy=JSON.parse(fs.readFileSync('public/reference/native-roster/practice-body-shader-policy.json'));
const programCode=fs.readFileSync('public'+api.NATIVE_HERO_BODY_REFERENCE.programUrl,'utf8');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function inputs(){return{
 passIndex:1,blobIndex:6,programCode,localSpace:'reflected-x',
 matrices:{objectToWorld:new THREE.Matrix4(),view:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},
 globals:{_MainLightDir:[0,1,0],_HeroEnvColor:[1,1,1],_HeroEvnIntensity:1,_HeroMainLightColor:[1,1,1],g_ExposureScale:[1,1,1,1],g_ColorMatrix:new THREE.Matrix4()},
 material:{_MainTex_ST:[1,1,0,0],_HightOffset:[.25,.75,.5,.5],_FresnelPow:2,_FresnelIntension:1,_RimColor:[0,0,0,0],_HurtColor:[0,0,0,0],_TriggerLevelOffset:0,_ConstCloudShadowColor:[.78,.78,.78],_MulColor:1,_PlayerId:0},
 mainTexture:new THREE.Texture(),sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'},
};}
test('plain material binds exact source/profile hashes, sampler and opaque render state',async()=>{
 assert.equal(hash(fs.readFileSync('public'+api.NATIVE_HERO_BODY_REFERENCE.policyUrl)),api.NATIVE_HERO_BODY_REFERENCE.policySha256);
 assert.equal(hash(programCode),api.NATIVE_HERO_BODY_REFERENCE.programSha256);
 const input=inputs();input.mainTexture.colorSpace=THREE.SRGBColorSpace;
 const m=await api.createNativeHeroBodyMaterial(input);
 assert.equal(m.glslVersion,THREE.GLSL3);assert.equal(m.toneMapped,false);assert.equal(m.blending,THREE.NoBlending);assert.equal(m.depthWrite,true);assert.equal(m.depthFunc,THREE.LessEqualDepth);assert.equal(m.side,THREE.FrontSide);
 assert.notEqual(m.uniforms._MainTex.value,input.mainTexture);assert.equal(input.mainTexture.colorSpace,THREE.SRGBColorSpace);
 assert.equal(m.uniforms._MainTex.value.colorSpace,THREE.NoColorSpace);assert.equal(m.uniforms._MainTex.value.flipY,true);assert.equal(m.uniforms._MainTex.value.generateMipmaps,false);assert.equal(m.uniforms._MainTex.value.wrapS,THREE.RepeatWrapping);assert.equal(m.uniforms._MainTex.value.minFilter,THREE.LinearFilter);
 assert.equal(m.uniforms.nativeLocalReflectionX.value,-1);assert.deepEqual([...m.uniforms.hlslcc_mtx4x4unity_ObjectToWorld.value],new THREE.Matrix4().elements);
 assert.deepEqual(m.uniforms._HightOffset.value.toArray(),input.material._HightOffset);
 // Fragment arithmetic remains byte-for-byte source apart from GLSL version
 // and unavailable explicit-uniform-location interface declarations.
 let fragment=programCode.split('\n#ifdef FRAGMENT\n')[1];fragment=fragment.replace(/\n#endif\s*$/,'').replace('#version 300 es\n','').replace('#define UNITY_SUPPORTS_UNIFORM_LOCATION 1','#define UNITY_SUPPORTS_UNIFORM_LOCATION 0');
 assert.equal(m.fragmentShader,fragment);assert.ok(!m.fragmentShader.includes('colorspace_fragment'));assert.ok(!m.fragmentShader.includes('tonemapping_fragment'));
 for(const name of policy.plainBody.requiredGlobalUniforms)assert.ok(m.uniforms[name],name);
 assert.ok(m.vertexShader.indexOf('#include <skinning_vertex>')<m.vertexShader.indexOf('nativeSourcePosition = vec4(transformed'));
 assert.match(m.vertexShader,/nativeSourceNormal\.x \*= nativeLocalReflectionX/);assert.match(m.vertexShader,/\(-in_POSITION0\.x\) \* _HightOffset\.x/);
 m.userData.nativeExtraTextures[0].dispose();m.dispose();input.mainTexture.dispose();
});
test('wrong programs, missing source values and unsupported samplers fail closed',async()=>{
 for(const alter of [i=>i.blobIndex=7,i=>i.passIndex=0,i=>i.programCode+='\n',i=>delete i.globals._HeroEnvColor,i=>delete i.globals.g_ColorMatrix,i=>delete i.material._HightOffset,i=>i.globals._HeroEvnIntensity=NaN,i=>i.sampler.mipBias=1,i=>delete i.sampler.flipY,i=>i.localSpace='guess']){
  const input=inputs();alter(input);await assert.rejects(api.createNativeHeroBodyMaterial(input));input.mainTexture.dispose();
 }
});
test('explicit reflection bridge preserves clip-space and native local-X after weighted skinning',()=>{
 const C=new THREE.Matrix4().makeScale(-1,1,1);
 const model=new THREE.Matrix4().compose(new THREE.Vector3(3,-2,5),new THREE.Quaternion().setFromEuler(new THREE.Euler(.2,.7,-.1)),new THREE.Vector3(1.1,.8,1.3));
 const camera=new THREE.PerspectiveCamera(45,1.3,.01,100);camera.position.set(1,5,12);camera.lookAt(0,1,0);camera.updateMatrixWorld();
 for(const local of ['unity-native','reflected-x'])for(const world of ['unity-native','reflected-x']){
  const native=api.nativeHeroBodyMatricesFromThree(model,camera.matrixWorldInverse,camera.projectionMatrix,{local,world});
  const localC=local==='reflected-x'?C:new THREE.Matrix4();
  const sourcePosition=new THREE.Vector3(-.4,.2,1.3),sourceNormal=new THREE.Vector3(.3,.5,.8).normalize();
  const browserPosition=sourcePosition.clone().applyMatrix4(localC),browserNormal=sourceNormal.clone().transformDirection(localC);
  const sourceBones=[new THREE.Matrix4().makeRotationY(.24),new THREE.Matrix4().makeTranslation(.2,-.1,.3)];const weights=[.35,.65];
  const browserSkin=new THREE.Matrix4().set(...Array(16).fill(0));const sourceSkin=new THREE.Matrix4().set(...Array(16).fill(0));
  sourceBones.forEach((b,i)=>{sourceSkin.elements=sourceSkin.elements.map((v,j)=>v+b.elements[j]*weights[i]);const reflected=localC.clone().multiply(b).multiply(localC);browserSkin.elements=browserSkin.elements.map((v,j)=>v+reflected.elements[j]*weights[i]);});
  const nativeSkinned=browserPosition.clone().applyMatrix4(browserSkin).applyMatrix4(localC);
  assert.ok(nativeSkinned.distanceTo(sourcePosition.clone().applyMatrix4(sourceSkin))<1e-12);
  assert.ok(Math.abs(nativeSkinned.x-sourcePosition.clone().applyMatrix4(sourceSkin).x)<1e-12,'height shaping uses unreflected native local X');
  const n4=new THREE.Vector4(browserNormal.x,browserNormal.y,browserNormal.z,0).applyMatrix4(browserSkin).applyMatrix4(localC);
  const expectedNormal=new THREE.Vector4(sourceNormal.x,sourceNormal.y,sourceNormal.z,0).applyMatrix4(sourceSkin);assert.ok(Math.hypot(...n4.toArray().map((v,i)=>v-expectedNormal.toArray()[i]))<1e-12);
  const actual=new THREE.Vector4(nativeSkinned.x,nativeSkinned.y,nativeSkinned.z,1).applyMatrix4(native.objectToWorld).applyMatrix4(native.viewProjection);
  const browser=browserPosition.clone().applyMatrix4(browserSkin);const expected=new THREE.Vector4(browser.x,browser.y,browser.z,1).applyMatrix4(model).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);assert.ok(Math.hypot(...actual.toArray().map((v,i)=>v-expected.toArray()[i]))<1e-11);
 }
});
// Independently decode the actual source packed coordinates, not only a label
// in the rig envelope. OBJ-export rounding is preserved (no float rewrite).
test('all three practice rig vertex arrays are source-X reflections',()=>{
 const source=JSON.parse(fs.readFileSync('public/assets/native/heroes/native-materials.json'));
 for(const h of source.heroes){const rig=JSON.parse(fs.readFileSync(`public/assets/native/heroes/${h.hero}.rig.json`));const p=h.mesh.data.m_CompressedMesh.m_Vertices;assert.equal(p.m_BitSize,16);assert.equal(rig.positions.length,p.m_NumItems);assert.equal(rig.coordinates.position,'(-x,y,z)');for(let i=0;i<p.m_NumItems;i++){const packed=p.m_Data[2*i]|(p.m_Data[2*i+1]<<8);const native=packed*p.m_Range/65535+p.m_Start;const expected=i%3===0?-native:native;assert.ok(Math.abs(rig.positions[i]-expected)<1e-7,`${h.hero} coordinate${i}`);}}
});
test('full-roster positions and normals use the same reflected native convention',()=>{
 const model=JSON.parse(fs.readFileSync('public/assets/native/full-roster/hero-105.model.json'));
 const r=model.renderers.find(r=>r.kind==='skinned');assert.equal(model.coordinates.position,'(-x,y,z)');
 // Independent packaged MeshHandler decode of source939b...:4614344448679332642.
 assert.equal(r.sourceMesh.sha256,'034eb1c1dcbb3c550562f64255a87ad6419230bd15e8db81416ed8c81ea51028');
 const nativePositions=[-.07746989519470415,-.09100751137582486,2.4446921348571777,-.18957177072529252,-.09225713748485143,2.015966243951992,-.16098657348131062,-.19384132659779985,1.9874851822170956,.18958561785517403,-.09225713748485143,2.015966243951992];
 const nativeNormals=[-.9137058921888763,-.32558325084985473,.24318118624879295];
 nativePositions.forEach((x,i)=>assert.ok(Math.abs(r.positions[i]-(i%3===0?-x:x))<1e-8));
 nativeNormals.forEach((x,i)=>assert.ok(Math.abs(r.normals[i]-(i===0?-x:x))<1e-9));
});
