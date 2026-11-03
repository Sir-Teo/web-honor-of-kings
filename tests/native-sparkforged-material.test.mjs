import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {compileSimulation} from '../scripts/simulation.mjs';

const api=await compileSimulation("export*from'./native-sparkforged-visual';export*from'./native-sparkforged-visual-profile';export*from'./native-angela-s3-material';");
const P=api.NATIVE_SPARKFORGED_VISUAL_PROFILE,read=url=>readFileSync('public'+url);
const sha=b=>createHash('sha256').update(b).digest('hex');
const source=JSON.parse(read(P.source.url)),manifest=JSON.parse(read(P.manifest.url));

test('Sparkforged compact material uses its exact recovered texture and material rather than Angela inputs',()=>{
  assert.equal(sha(read(P.source.url)),P.source.sha256);assert.equal(sha(read(P.manifest.url)),P.manifest.sha256);
  assert.equal(P.material.materialSource.identity,'455ab97777f336af:9091000639536932322');
  assert.equal(P.material.materialSource.name,'shandian_bo_0016');
  assert.equal(sha(read(P.material.texture.url)),P.material.texture.sha256);
  assert.equal(sha(read(P.material.variant.programUrl)),P.material.variant.programSha256);
  assert.deepEqual(P.material.savedUniforms,manifest.material.savedUniforms);
  assert.equal(P.material.savedUniforms._TintColor[3],1);assert.equal(P.material.renderState.zTest,4);
  assert.deepEqual(P.material.variant.keywords,['_DUMMY']);assert.equal(P.material.variant.blobIndex,8);
});

test('Sparkforged prepared geometry retains all original native position words, packed colors and UVs',()=>{
  for(let index=0;index<6;index++){
    const geometry=api.prepareSparkforgedRibbonFixture(index),native=source.line.fixtures[index];
    assert.equal(geometry.name,native.name);assert.deepEqual([...geometry.indices],native.indices);
    const words=new Uint32Array(geometry.positions.buffer);
    for(let i=0;i<4;i++){
      for(let k=0;k<3;k++)assert.equal(words[i*3+k],native.vertices[i].wordsU32[k]);
      assert.deepEqual([...geometry.colors.slice(i*4,i*4+4)],[255,255,255,255]);
      assert.deepEqual([...geometry.uv.slice(i*4,i*4+2)],native.vertices[i].uv);
    }
    assert.deepEqual(api.sparkforgedAtlasTile(index).offset,source.sprite.uvFixtures[index].offset);
  }
  for(const invalid of[-1,6,NaN,1.5]){
    assert.throws(()=>api.prepareSparkforgedRibbonFixture(invalid),/fixture0/);
    assert.throws(()=>api.sparkforgedAtlasTile(invalid),/frame0/);
  }
});

test('shared source Additive factory preserves Sparkforged uniforms, depth, blend and fragment arithmetic',async()=>{
  const input={layer:'beam',passIndex:0,blobIndex:8,keywords:['_DUMMY'],programCode:read(P.material.variant.programUrl).toString(),
    localSpace:'unity-native',matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},
    globals:{_Time:[0,0,0,0],_UVTime:[0,0,0,0]},mainTexture:new THREE.Texture(),rgbWriteMaskContract:'opaque-default-no-alpha-bits',
    sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}};
  const material=await api.createNativeSourceAdditiveMaterial(input,P.material);
  try{
    assert.deepEqual(material.uniforms._TintColor.value.toArray(),[.5,.5,.5,1]);
    assert.equal(material.depthFunc,THREE.LessEqualDepth);assert.equal(material.depthWrite,false);
    assert.equal(material.blendSrc,THREE.SrcAlphaFactor);assert.equal(material.blendDst,THREE.OneFactor);
    assert.equal(material.blendSrcAlpha,THREE.SrcAlphaFactor);assert.equal(material.blendDstAlpha,THREE.OneFactor);
    assert.deepEqual(material.userData.nativeProjectileVisual.proof,P.source);
    const fragment=input.programCode.split('\n#ifdef FRAGMENT\n')[1].replace(/\n#endif\s*$/,'').replace('#version 300 es\n','').replace('#define UNITY_SUPPORTS_UNIFORM_LOCATION 1','#define UNITY_SUPPORTS_UNIFORM_LOCATION 0');
    assert.equal(material.fragmentShader,fragment);
    assert.notEqual(material.uniforms._MainTex.value,input.mainTexture);
    assert.equal(material.uniforms._MainTex.value.colorSpace,THREE.NoColorSpace);
    await assert.rejects(api.createNativeSourceAdditiveMaterial(input,{...P.material,renderState:{zTest:1}}),/depth comparison/);
  }finally{material.uniforms._MainTex.value.dispose();material.dispose();input.mainTexture.dispose();}
});
