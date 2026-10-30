import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
const result=await build({stdin:{contents:"export * as THREE from 'three'; export {createNativeHeroRig,cloneNativeHero} from './src/native-hero'; export {bindNativeBodyDrawMatrices,applyNativePracticeBody} from './src/native-practice-body';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {THREE,createNativeHeroRig,cloneNativeHero,bindNativeBodyDrawMatrices,applyNativePracticeBody}=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text+'\n//# sourceURL=virtual:practice-body-clones\n').toString('base64')}`);
test('each cloned practice actor updates shared shader matrices from its own mesh and current camera',async()=>{
 const data=JSON.parse(await readFile('public/assets/native/heroes/arthur.rig.json','utf8'));
 const names=['hlslcc_mtx4x4unity_ObjectToWorld','hlslcc_mtx4x4unity_MatrixV','hlslcc_mtx4x4unity_MatrixVP'];
 const material=new THREE.ShaderMaterial({uniforms:Object.fromEntries(names.map(name=>[name,{value:new Float32Array(16)}]))});
 material.userData.nativeHeroBodyReference={conditionalReferenceOnly:true};
 const prototype=createNativeHeroRig(data,material);bindNativeBodyDrawMatrices(prototype);
 const actors=[cloneNativeHero(prototype),cloneNativeHero(prototype)];
 actors[0].position.set(2,1,-4);actors[1].position.set(-7,3,9);actors[1].rotation.y=.7;
 const camera=new THREE.PerspectiveCamera(30,16/9,.3,1000);camera.position.set(1,12,-18);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const C=new THREE.Matrix4().makeScale(-1,1,1),observed=[];
 for(const actor of [...actors,actors[0]]){
  actor.updateMatrixWorld(true);bindNativeBodyDrawMatrices(actor);
  let mesh;actor.traverse(object=>{if(object.isSkinnedMesh)mesh=object;});
  assert.equal(mesh.material,material,'SkeletonUtils intentionally shares the prototype shader');
  mesh.onBeforeRender(null,null,camera);
  const expected=[C.clone().multiply(mesh.matrixWorld).multiply(C),camera.matrixWorldInverse.clone().multiply(C),camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(C)];
  for(let i=0;i<names.length;i++)assert.deepEqual([...material.uniforms[names[i]].value],expected[i].elements.map(Math.fround));
  observed.push([...material.uniforms[names[0]].value]);
  assert.equal(material.uniformsNeedUpdate,true);
 }
 assert.notDeepEqual(observed[0],observed[1]);assert.deepEqual(observed[0],observed[2],'redrawing the first actor restores its matrices');
 camera.position.x+=5;camera.lookAt(0,0,0);camera.updateMatrixWorld();
 let mesh;actors[0].traverse(object=>{if(object.isSkinnedMesh)mesh=object;});mesh.onBeforeRender(null,null,camera);
 assert.deepEqual([...material.uniforms[names[1]].value],camera.matrixWorldInverse.clone().multiply(C).elements.map(Math.fround));
 for(const actor of actors)actor.traverse(object=>{if(object.isSkinnedMesh)object.skeleton.dispose();});
 prototype.traverse(object=>{if(object.isSkinnedMesh){object.skeleton.dispose();object.geometry.dispose();}});material.dispose();
});

test('a transient body-source failure can recover while successful source loading stays cached',async()=>{
 const data=JSON.parse(await readFile('public/assets/native/heroes/arthur.rig.json','utf8'));
 const files=new Map(await Promise.all([
  '/reference/native-roster/practice-body-shader-policy.json',
  '/assets/native/heroes/shader-programs/6da128789fa09866-9-blob6.glsl',
  '/assets/native/heroes/shader-programs/6da128789fa09866-9-blob1.glsl',
 ].map(async url=>[url,await readFile('public'+url,'utf8')])));
 const originalFetch=globalThis.fetch;let recovered=false,calls=0;
 globalThis.fetch=async url=>{calls++;return{ok:recovered,status:recovered?200:503,text:async()=>files.get(url)};};
 const roots=[],outlines=[];
 const fresh=()=>{const group=createNativeHeroRig(data,new THREE.MeshBasicMaterial({map:new THREE.Texture()}));roots.push(group);return group;};
 try{
  await assert.rejects(applyNativePracticeBody(fresh(),'arthur',[0,1,0]),/503/);assert.equal(calls,3);
  recovered=true;outlines.push((await applyNativePracticeBody(fresh(),'arthur',[0,1,0])).outlineMaterial);assert.equal(calls,6);
  outlines.push((await applyNativePracticeBody(fresh(),'arthur',[0,1,0])).outlineMaterial);assert.equal(calls,6,'successful policy/program data is reused');
 }finally{
  globalThis.fetch=originalFetch;outlines.forEach(material=>material.dispose());
  for(const root of roots)root.traverse(object=>{if(object.isSkinnedMesh){object.skeleton.dispose();object.geometry.dispose();object.material.map?.dispose();for(const texture of object.material.userData.nativeExtraTextures??[])texture.dispose();object.material.dispose();}});
 }
});
