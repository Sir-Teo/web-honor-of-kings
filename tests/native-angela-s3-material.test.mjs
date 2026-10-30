import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import crypto from'node:crypto';import*as THREE from'three';import{build}from'esbuild';
const bundled=await build({stdin:{contents:"export*from'./src/native-angela-s3-material';export*from'./src/native-angela-s3-material-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const profiles=api.NATIVE_ANGELA_S3_MATERIAL_PROFILES;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const input=layer=>({layer,passIndex:0,blobIndex:profiles[layer].variant.blobIndex,keywords:profiles[layer].variant.keywords,programCode:fs.readFileSync('public'+profiles[layer].variant.programUrl,'utf8'),localSpace:'unity-native',matrices:{objectToWorld:new THREE.Matrix4(),viewProjection:new THREE.Matrix4()},globals:{_Time:[0,0,0,0],_UVTime:[0,0,0,0]},mainTexture:new THREE.Texture(),rgbWriteMaskContract:'opaque-default-no-alpha-bits',sampler:{filterMode:1,wrapU:0,wrapV:0,anisotropy:1,mipBias:0,mipCount:1,flipY:true,colorDomain:'native-encoded-rgb'}});
test('LOD4 renderer-to-material-to-texture joins choose Additive8/noTint and10/Tint rather than linear variants',()=>{
 const proof=JSON.parse(fs.readFileSync('public'+profiles.beam.proof.url));
 assert.equal(hash(fs.readFileSync('public'+profiles.beam.proof.url)),profiles.beam.proof.sha256);
 assert.equal(hash(fs.readFileSync('public'+proof.manifest.url)),proof.manifest.sha256);
 assert.equal(profiles.glow.variant.blobIndex,8);assert.equal(profiles.beam.variant.blobIndex,10);
 assert.deepEqual(profiles.glow.variant.keywords,['_DUMMY']);assert.deepEqual(profiles.beam.variant.keywords,['_DUMMY','_TINTCOLOR_ON']);
 assert.equal(profiles.glow.renderers.length,2);assert.equal(profiles.beam.renderers[0].renderModeRaw,4);
 for(const p of Object.values(profiles)){
  assert.equal(hash(fs.readFileSync('public'+p.variant.programUrl)),p.variant.programSha256);
  assert.equal(hash(fs.readFileSync('public'+p.texture.url)),p.texture.sha256);
  const row=proof.passes[0].programs.find(r=>r.blobIndex===p.variant.blobIndex);
  assert.equal(row.parameterBlobIndex,p.variant.parameterBlobIndex);
  assert.equal(p.renderState.colorMask,14);assert.deepEqual(p.requiredCallerGlobals,['_Time','_UVTime']);
 }
});
test('factory preserves source additive RGB/alpha factors, individual depth states and unmodified fragment arithmetic',async()=>{
 for(const layer of ['glow','beam']){
  const i=input(layer),m=await api.createNativeAngelaS3Material(i),p=profiles[layer];
  assert.equal(m.blendSrc,THREE.SrcAlphaFactor);assert.equal(m.blendDst,THREE.OneFactor);
  assert.equal(m.blendSrcAlpha,THREE.SrcAlphaFactor);assert.equal(m.blendDstAlpha,THREE.OneFactor);
  assert.equal(m.side,THREE.DoubleSide);assert.equal(m.forceSinglePass,true);assert.equal(m.depthWrite,false);
  assert.equal(m.depthFunc,layer==='glow'?THREE.AlwaysDepth:THREE.LessEqualDepth);
  assert.equal(m.userData.nativeProjectileVisual.sourceColorMask,14);
  const fragment=i.programCode.split('\n#ifdef FRAGMENT\n')[1].replace(/\n#endif\s*$/,'').replace('#version 300 es\n','').replace('#define UNITY_SUPPORTS_UNIFORM_LOCATION 1','#define UNITY_SUPPORTS_UNIFORM_LOCATION 0');
  assert.equal(m.fragmentShader,fragment);assert.ok(!fragment.includes('g_ExposureScale'));assert.ok(!fragment.includes('discard;'));
  assert.deepEqual(m.uniforms._TintColor.value.toArray(),p.savedUniforms._TintColor);
  assert.notEqual(m.uniforms._MainTex.value,i.mainTexture);assert.equal(m.uniforms._MainTex.value.colorSpace,THREE.NoColorSpace);
  m.dispose();m.uniforms._MainTex.value.dispose();i.mainTexture.dispose();
 }
 const wrong=input('beam');wrong.blobIndex=12;await assert.rejects(api.createNativeAngelaS3Material(wrong),/variant/);
 const code=input('beam');code.programCode+=' ';await assert.rejects(api.createNativeAngelaS3Material(code),/SHA256/);
});
test('RGB-only contract validates actual zero alpha bits at draw and rejects RGBA/offscreen targets',async()=>{
 const m=await api.createNativeAngelaS3Material(input('beam'));
 const renderer=(alpha,bits,target=null)=>({getRenderTarget:()=>target,getContext:()=>({ALPHA_BITS:0x0d55,getContextAttributes:()=>({alpha}),getParameter:p=>{assert.equal(p,0x0d55);return bits;}})});
 api.assertNativeS3OpaquePresentation(renderer(false,0));m.onBeforeRender(renderer(false,0));
 assert.throws(()=>m.onBeforeRender(renderer(false,8)),/ALPHA_BITS=0/);
 assert.throws(()=>m.onBeforeRender(renderer(true,0)),/ALPHA_BITS=0/);
 assert.throws(()=>m.onBeforeRender(renderer(false,0,{})),/ALPHA_BITS=0/);
 const wrong=input('beam');delete wrong.rgbWriteMaskContract;await assert.rejects(api.createNativeAngelaS3Material(wrong),/RGB-only/);
});
test('both explicit time vectors are required and source asset loader rejects unauthenticated bytes',async()=>{
 const i=input('glow');delete i.globals._UVTime;await assert.rejects(api.createNativeAngelaS3Material(i),/UVTime/);
 const original=globalThis.fetch;
 try{globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer});await assert.rejects(api.loadNativeAngelaS3MaterialAssets('beam'),/hash mismatch/);}
 finally{globalThis.fetch=original;}
});
