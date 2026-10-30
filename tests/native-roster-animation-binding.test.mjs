import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import * as THREE from 'three';
const bundle=await build({stdin:{contents:"export {createNativeRosterModel} from './src/native-roster-model'; export {compileNativeAnimation} from './src/native-animation';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {createNativeRosterModel,compileNativeAnimation}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const index=JSON.parse(await readFile('public/assets/native/full-roster/index.json','utf8'));
let bound=0;
for(const entry of index.models){
  const data=JSON.parse(await readFile('public'+entry.url,'utf8'));
  test(`${entry.id}: source transform tracks bind only their exact native Animation owner`,async()=>{
    const materials=new Map(data.renderers.map(r=>[r.id,r.materials.map(()=>new THREE.MeshBasicMaterial())]));
    const {nodes}=createNativeRosterModel(data,materials);
    for(const source of data.clips){
      if(!source.url||!source.supportedTransformBinding)continue;
      const node=data.nodes[source.animationOwner.rootNode],owner=nodes[source.animationOwner.rootNode];
      assert.equal(node.id,source.animationOwner.rootTransformId);assert.equal(node.fileKey,source.animationOwner.rootTransformFileKey);
      owner.userData.nativeAnimationRootPathId=node.id;owner.userData.nativeAnimationRootFileKey=node.fileKey;
      const clip=JSON.parse(await readFile('public'+source.url,'utf8'));
      const compiled=compileNativeAnimation(owner,clip);
      assert.deepEqual(compiled.missing,[],source.name);assert.equal(compiled.clip.tracks.length,clip.tracks.length,source.name);
      assert.ok(compiled.clip.tracks.length>0,source.name);bound++;
    }
  });
}
test('all205 transform-binding cases were exercised, including clips with separate unimplemented properties',()=>assert.equal(bound,205));
