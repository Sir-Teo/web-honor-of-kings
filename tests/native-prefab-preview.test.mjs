import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const bundled=await build({stdin:{contents:"export * from './src/native-roster-property-preview';export * from './src/native-prefab-preview-profile';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text+'\n//# sourceURL=virtual:native-prefab-preview\n').toString('base64')}`);
const profile=api.NATIVE_PREFAB_PREVIEW_PROFILE;
const data=JSON.parse(await readFile('public/assets/native/full-roster/hero-118.model.json','utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');

test('thirteen retained-prefab previews stay bound to exact legacy construction/no-op evidence and clip bytes',async()=>{
  assert.equal(hash(await readFile('public'+profile.proofUrl)),profile.proofSha256);
  assert.equal(hash(await readFile('public/assets/native/full-roster/hero-118.model.json')),profile.modelSha256);
  let count=0;
  for(const clip of data.clips){
    const binding=api.nativePrefabPreviewBinding(data.id,profile.modelSha256,clip);
    if(!binding)continue;
    const bytes=await readFile('public'+clip.url);assert.equal(hash(bytes),binding.sha256);
    const source=JSON.parse(bytes);
    assert.doesNotThrow(()=>api.validateNativePrefabPreview(data,clip,source,binding));count++;
  }
  assert.equal(count,13);
});

test('no-op preview refuses a newly present target or changed property rather than retargeting it',async()=>{
  const clip=data.clips.find(c=>api.nativePrefabPreviewBinding(data.id,profile.modelSha256,c));
  const binding=api.nativePrefabPreviewBinding(data.id,profile.modelSha256,clip),source=JSON.parse(await readFile('public'+clip.url,'utf8'));
  const changed=structuredClone(data);changed.nodes.push({...changed.nodes[clip.animationOwner.rootNode],id:'fixture-only',name:binding.path,parent:clip.animationOwner.rootNode});
  assert.throws(()=>api.validateNativePrefabPreview(changed,clip,source,binding),/target now exists/);
  const changedClip=structuredClone(source);changedClip.property_tracks[0].values[0]=.5;
  assert.throws(()=>api.validateNativePrefabPreview(data,clip,changedClip,binding),/property changed/);
});

test('changed provenance, incomplete transforms and other heroes remain unadmitted',()=>{
  const clip=data.clips.find(c=>api.nativePrefabPreviewBinding(data.id,profile.modelSha256,c));
  assert.equal(api.nativePrefabPreviewBinding(data.id,'changed',clip),undefined);
  assert.equal(api.nativePrefabPreviewBinding('hero-537',profile.modelSha256,clip),undefined);
  assert.equal(api.nativePrefabPreviewBinding(data.id,profile.modelSha256,{...clip,sha256:'changed'}),undefined);
  assert.equal(api.nativePrefabPreviewBinding(data.id,profile.modelSha256,{...clip,supportedTransformBinding:false}),undefined);
});
