import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash}from'node:crypto';
import {build}from'esbuild';
const out=await build({stdin:{contents:"export {nativeFoliageLightmapMaterial,disposeNativeObject}from'./src/native-assets';export {Texture,MeshBasicMaterial,Group,Mesh,PlaneGeometry,NoColorSpace,SRGBColorSpace}from'three';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const profile=await read('public/assets/native/lighting-high/manifest.json');
const proof=await read('public/reference/native-lighting/artist-reference-proof.json');
const scene=await read('public/assets/native/map-high/manifest.json');
const shaders=await read('public/assets/native/map-high/shaders/manifest.json');
test('actualHIGH profile is source-proven ordinal5 withexact shader/material joins',async()=>{
 assert.equal(proof.status,'verified');assert.equal(proof.ordinal5.ordinal,5);assert.equal(proof.ordinal5.chunkIndex,2);assert.equal(proof.ordinal5.localIndex,1);
 assert.equal(profile.source.fileKey,proof.ordinal5.fileKey);assert.equal(profile.source.pathId,proof.ordinal5.pathId);assert.equal(profile.source.sha256,proof.ordinal5.sourceSha256);
 assert.equal(createHash('sha256').update(await readFile('public/reference/native-lighting/artist-reference-proof.json')).digest('hex'),profile.referenceProof.sha256);
 const shader=shaders.shaders.find(s=>s.file_key==='4aa0b50cd831e118');assert.equal(shader.materials.length,20);
 for(const name of shader.materials)assert.equal(scene.materials[name].shader.m_PathID,shader.path_id);
 for(const texture of Object.values(profile.textures)){assert.equal(texture.textureSettings.m_WrapU,1);assert.equal(texture.textureSettings.m_WrapV,1);assert.equal(texture.textureSettings.m_FilterMode,1);}
});
test('per-instance correction preserves original material andraw Gamma math',()=>{
 const source=new api.MeshBasicMaterial({map:new api.Texture()});source.map.colorSpace=api.SRGBColorSpace;const correction=new api.Texture();correction.colorSpace=api.NoColorSpace;
 const entries=profile.entries.slice(0,2);const materials=entries.map(e=>api.nativeFoliageLightmapMaterial(source,correction,e));
 assert.notEqual(materials[0],materials[1]);assert.notEqual(materials[0].map,source.map);assert.equal(source.map.colorSpace,api.SRGBColorSpace);assert.equal(source.toneMapped,true);
 for(let i=0;i<materials.length;i++){
  const m=materials[i];assert.equal(m.map.colorSpace,api.NoColorSpace);assert.equal(m.toneMapped,false);
  const shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>\n#include <colorspace_fragment>'};m.onBeforeCompile(shader,undefined);
  assert.match(shader.vertexShader,/nativeUv1 \* nativeLightmapST.xy \+ nativeLightmapST.zw/);assert.match(shader.fragmentShader,/texture2D\(nativeLightmap, vNativeLightmapUv\).rgb \* 2.0 - 1.0/);assert.ok(!shader.fragmentShader.includes('#include <colorspace_fragment>'));
  assert.equal(shader.uniforms.nativeLightmap.value,correction);assert.deepEqual(shader.uniforms.nativeLightmapST.value.toArray(),Object.values(entries[i].lightmapST));
 }
});
test('source-associated correction textures are disposed withmaterial clones',()=>{
 const albedo=new api.Texture(),correction=new api.Texture();let disposed=0;correction.addEventListener('dispose',()=>disposed++);
 const m=api.nativeFoliageLightmapMaterial(new api.MeshBasicMaterial({map:albedo}),correction,profile.entries[0]);const group=new api.Group();group.add(new api.Mesh(new api.PlaneGeometry(),m));api.disposeNativeObject(group);assert.equal(disposed,1);
});
