import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import * as THREE from 'three';
const bundle=await build({stdin:{contents:"export * from './src/native-shadow-material';export * from './src/native-shadow-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {NATIVE_SHADOW_PROFILE:profile,nativeShadowBinding,createNativeShadowMaterial}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const policy=JSON.parse(await readFile('public'+profile.proofUrl,'utf8'));

test('shadow implementation remains bound to native engine defaults, single-pass shader and exact17 source meshes',async()=>{
  assert.equal(hash(await readFile('public'+profile.proofUrl)),profile.proofSha256);
  assert.equal(hash(await readFile('public'+policy.engineColorDefault.proofUrl)),profile.engineColorDefaultProofSha256);
  assert.equal(hash(await readFile('public'+profile.shaderProgramUrl)),profile.shaderProgramSha256);
  assert.equal(policy.shader.singleSerializedSubshaderAndPass,true);
  assert.deepEqual(policy.engineColorDefault.value,[1,1,1,1]);
  assert.equal(policy.renderers.length,17);
  for(const source of policy.renderers){
    const binding=nativeShadowBinding(source.rendererId,source.sourceRenderer.sha256,source.materialSource.sha256);
    assert.ok(binding,source.rendererId);assert.equal(binding.groundLevel,source.groundLevel);
    assert.equal(binding.textureUrl,source.mainTexture.url);assert.equal(source.textureMipFields.m_MipCount,1);
    assert.equal(hash(await readFile('public'+binding.textureUrl)),source.mainTexture.sha256);
  }
  assert.equal(nativeShadowBinding(policy.renderers[0].rendererId,'wrong','wrong'),undefined);
});

test('native multiplyRGB/depth/sampler state preserves destination alpha and encoded source RGB',()=>{
  const source=policy.renderers[0],binding=nativeShadowBinding(source.rendererId,source.sourceRenderer.sha256,source.materialSource.sha256);
  const texture=new THREE.Texture(),material=createNativeShadowMaterial(texture,binding);
  assert.equal(policy.renderStateNames.srcBlend,'Zero');assert.equal(material.blendSrc,THREE.ZeroFactor);
  assert.equal(policy.renderStateNames.destBlend,'SrcColor');assert.equal(material.blendDst,THREE.SrcColorFactor);
  assert.equal(policy.shader.state.rtBlend0.colMask.val,14);
  assert.equal(material.blendSrcAlpha,THREE.ZeroFactor);assert.equal(material.blendDstAlpha,THREE.OneFactor);
  assert.equal(material.depthWrite,false);assert.equal(material.depthFunc,THREE.LessEqualDepth);assert.equal(material.side,THREE.FrontSide);
  assert.equal(texture.colorSpace,THREE.NoColorSpace);assert.equal(texture.generateMipmaps,false);
  assert.equal(texture.minFilter,THREE.LinearFilter);assert.equal(texture.magFilter,THREE.LinearFilter);
  assert.equal(texture.wrapS,THREE.RepeatWrapping);assert.equal(texture.wrapT,THREE.RepeatWrapping);
  assert.deepEqual(material.uniforms.nativeVertexColor.value.toArray(),policy.engineColorDefault.value);
  assert.equal(material.uniforms.nativeGroundLevel.value,source.groundLevel);
  material.dispose();texture.dispose();
});
