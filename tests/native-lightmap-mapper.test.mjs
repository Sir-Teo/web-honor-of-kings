import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile}from'node:fs/promises';
import {createHash}from'node:crypto';
import {build}from'esbuild';
const output=await build({stdin:{contents:"export * from './src/native-lightmap-mapper'; export {OBJLoader} from 'three/addons/loaders/OBJLoader.js';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
const scene=JSON.parse(await readFile('public/assets/native/map-high/manifest.json','utf8'));
const lightmaps=JSON.parse(await readFile('public/assets/native/lighting-high/manifest.json','utf8'));
const shaders=JSON.parse(await readFile('public/assets/native/map-high/shaders/manifest.json','utf8'));
const shader=shaders.shaders.find(s=>s.file_key===api.NATIVE_HIGH_FOLIAGE_SHADER);
test('all356 source names join exactly; only requested native shader qualifies',()=>{
 assert.equal(lightmaps.entries.length,356);
 for(const entry of lightmaps.entries){assert.equal(scene.objects.filter(o=>o.instance_name===entry.objectName).length,1);assert.equal(api.matchNativeFoliageLightmap(shader.file_key,entry.objectName,lightmaps.entries),entry);}
 assert.equal(api.matchNativeFoliageLightmap('other',lightmaps.entries[0].objectName,lightmaps.entries),undefined);
 assert.throws(()=>api.matchNativeFoliageLightmap(shader.file_key,lightmaps.entries[0].objectName,[lightmaps.entries[0],lightmaps.entries[0]]));
});
test('actual HIGH foliage OBJ corners map to native UV1 with Float32 position checks',async()=>{
 const records=scene.objects.filter(o=>o.attributes&&o.materials.some(name=>shader.materials.includes(name))&&lightmaps.entries.some(e=>e.objectName===o.instance_name));
 assert.ok(records.length>0);let checked=0;
 for(const record of records){
  const raw=await readFile('public/assets/native/map-high/'+record.file,'utf8');
  assert.equal(createHash('sha256').update(raw).digest('hex'),record.sha256);
  const attrRaw=await readFile('public/assets/native/map-high/'+record.attributes.file);assert.equal(createHash('sha256').update(attrRaw).digest('hex'),record.attributes.sha256);const attr=JSON.parse(attrRaw);
  if(!attr.channels.uv1)continue;
  const obj=new api.OBJLoader().parse(raw);
  obj.traverse(child=>{if(!child.isMesh)return;const positions=child.geometry.getAttribute('position').array;const result=api.nativeUv1ForObjGroup(raw,child.name,attr.vertex_count,attr.channels.uv1,positions);assert.equal(result.length/2,positions.length/3);const changed=positions.slice();changed[0]+=1;assert.throws(()=>api.nativeUv1ForObjGroup(raw,child.name,attr.vertex_count,attr.channels.uv1,changed));checked++;});
 }
 assert.ok(checked>30,`only ${checked} real groups checked`);
});
test('native shader UV and additive arithmetic are preserved without clipping',async()=>{
 const glsl=await readFile('public/assets/native/map-high/shaders/4aa0b50cd831e118-9.glsl.txt','utf8');assert.match(glsl,/in_TEXCOORD1.xy \* _LightmapST.xy \+ _LightmapST.zw/);assert.match(glsl,/u_xlat16_2.xyz \* vec3\(2.0, 2.0, 2.0\) \+ vec3\(-1.0, -1.0, -1.0\)/);
 const st=lightmaps.entries[0].lightmapST;assert.deepEqual(api.nativeLightmapUv([0,1],st),[st.z,st.y+st.w]);assert.deepEqual(api.nativeFoliageAdditiveRgb([.2,.4,.6],[0,.5,1]),[-.8,.3999999999999999,1.6]);
});
