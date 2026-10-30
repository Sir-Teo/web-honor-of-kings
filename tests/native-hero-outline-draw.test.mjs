import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export * as THREE from 'three'; export {createNativeHeroRig,cloneNativeHero} from './src/native-hero'; export * from './src/native-hero-outline';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {THREE,createNativeHeroRig,cloneNativeHero,addNativeHeroOutlineDraws,NATIVE_HERO_VERTEX_RENDER_ORDER}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('outline is an ordered second draw sharing each actor skeleton and exact animated world transform',async()=>{
 const rig=JSON.parse(await readFile('public/assets/native/heroes/hou-yi.rig.json','utf8'));
 const bodyMaterial=new THREE.ShaderMaterial();bodyMaterial.userData.nativeHeroBodyReference={};
 const material=new THREE.ShaderMaterial({depthWrite:false,uniforms:Object.fromEntries(['hlslcc_mtx4x4unity_ObjectToWorld','hlslcc_mtx4x4unity_MatrixVP'].map(name=>[name,{value:new Float32Array(16)}]))});material.userData.nativeHeroOutlineReference={};
 const prototype=createNativeHeroRig(rig,bodyMaterial),actors=[cloneNativeHero(prototype),cloneNativeHero(prototype)];
 const camera=new THREE.PerspectiveCamera(30,16/9,.3,1000);camera.position.set(3,12,-18);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const C=new THREE.Matrix4().makeScale(-1,1,1),observed=[];
 for(const [i,actor] of actors.entries()){
  actor.position.set(i*7,2,-3);actor.rotation.y=i*.7;actor.scale.setScalar(.5);
  let body;actor.traverse(object=>{if(object.isSkinnedMesh)body=object;});
  const bones=body.skeleton.bones.length,[outline]=addNativeHeroOutlineDraws(actor,material);
  assert.equal(outline.parent,body);assert.equal(outline.geometry,body.geometry);assert.equal(outline.skeleton,body.skeleton);assert.equal(outline.skeleton.bones.length,bones);
  assert.deepEqual(outline.bindMatrix.elements,body.bindMatrix.elements);assert.equal(outline.bindMode,body.bindMode);
  assert.equal(outline.renderOrder,NATIVE_HERO_VERTEX_RENDER_ORDER);assert.ok(outline.renderOrder>body.renderOrder);assert.equal(outline.material.transparent,false);
  body.skeleton.bones.at(-1).rotation.x+=.2;actor.updateMatrixWorld(true);
  assert.deepEqual(outline.matrixWorld.elements,body.matrixWorld.elements);
  outline.onBeforeRender(null,null,camera);
  const expected=C.clone().multiply(body.matrixWorld).multiply(C).elements.map(Math.fround);
  assert.deepEqual([...material.uniforms.hlslcc_mtx4x4unity_ObjectToWorld.value],expected);observed.push(expected);
  assert.deepEqual([...material.uniforms.hlslcc_mtx4x4unity_MatrixVP.value],camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(C).elements.map(Math.fround));
  assert.throws(()=>addNativeHeroOutlineDraws(actor,material),/already attached/);
  body.visible=false;assert.equal(outline.parent.visible,false,'body visibility also gates its outline');body.skeleton.dispose();
 }
 assert.notDeepEqual(observed[0],observed[1]);
 prototype.traverse(object=>{if(object.isSkinnedMesh){object.geometry.dispose();object.skeleton.dispose();}});bodyMaterial.dispose();material.dispose();
});
