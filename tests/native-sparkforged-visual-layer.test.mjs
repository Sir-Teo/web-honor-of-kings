import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {compileSimulation} from '../scripts/simulation.mjs';
const {NativeSparkforgedVisualLayer,prepareSparkforgedLiveRibbon}=await compileSimulation("export*from'./native-sparkforged-visual-layer';export*from'./native-sparkforged-line';");
function setup(){
  const material=new THREE.ShaderMaterial({uniforms:{_MainTex_ST:{value:new THREE.Vector4()},hlslcc_mtx4x4unity_ObjectToWorld:{value:new Float32Array(16)},hlslcc_mtx4x4unity_MatrixVP:{value:new Float32Array(16)},_Time:{value:new THREE.Vector4()},_UVTime:{value:new THREE.Vector4()}}});
  material.userData.nativeProjectileVisual={};
  const texture=new THREE.Texture(),layer=new NativeSparkforgedVisualLayer(material,texture),camera=new THREE.PerspectiveCamera(30,1,.3,1000);
  camera.position.set(0,10,-15);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const source=new THREE.Object3D(),target=new THREE.Object3D();target.position.set(6,0,0);
  const actors=new Map([[1,source],[2,target]]),beam={sequence:7,sourceId:1,targetId:2,ageMs:0};
  return{layer,material,texture,camera,source,target,beam,sync:(dt=.016,beams=[beam])=>layer.sync(beams,camera,id=>actors.get(id),dt)};
}
test('live visual uses source local offset/current root transforms and reuses unchanged geometry buffers',()=>{
  const f=setup();try{
    f.source.scale.set(2,2,2);f.source.rotation.z=.2;f.sync();assert.equal(f.layer.activeCount,0);
    for(let i=0;i<3;i++)f.sync();assert.equal(f.layer.activeCount,1);
    const mesh=f.layer.group.children[0],position=mesh.geometry.getAttribute('position'),version=position.version;
    const reflection=new THREE.Matrix4().makeScale(-1,1,1),first=f.camera.matrixWorldInverse.clone().multiply(reflection),second=reflection.clone().multiply(f.camera.matrixWorld);
    const offset=Math.fround(1500*Math.fround(.001));
    const ends=[f.source,f.target].map(actor=>{const p=new THREE.Vector3(0,offset,0).applyMatrix4(actor.matrixWorld);return[-p.x,p.y,p.z];});
    const expected=prepareSparkforgedLiveRibbon(ends,first.elements,second.elements);
    assert.deepEqual([...position.array],[...expected.positions]);
    f.sync();assert.equal(position.version,version);assert.equal(mesh.geometry.getAttribute('position'),position);
    f.target.position.z+=1;f.sync();assert.equal(position.version,version+1);
    mesh.onBeforeRender();assert.equal(f.material.uniformsNeedUpdate,true);
    assert.deepEqual([...f.material.uniforms.hlslcc_mtx4x4unity_MatrixVP.value],Array.from(new Float32Array(new THREE.Matrix4().multiplyMatrices(f.camera.projectionMatrix,f.camera.matrixWorldInverse).multiply(reflection).elements)));
  }finally{f.layer.dispose();}
});
test('pause neither births nor advances atlas; missing roots and500ms expiry release owned meshes',()=>{
  const f=setup();let disposed=0;try{
    f.sync(0);assert.equal(f.layer.group.children.length,0);
    for(let i=0;i<5;i++)f.sync();const mesh=f.layer.group.children[0];assert.equal(mesh.visible,true);
    mesh.onBeforeRender();const tile=f.material.uniforms._MainTex_ST.value.toArray();
    for(let i=0;i<30;i++)f.sync(0);mesh.onBeforeRender();assert.deepEqual(f.material.uniforms._MainTex_ST.value.toArray(),tile);
    mesh.geometry.addEventListener('dispose',()=>disposed++);f.beam.ageMs=500;f.sync();assert.equal(f.layer.group.children.length,0);assert.equal(disposed,1);
    f.beam.ageMs=0;f.layer.sync([f.beam],f.camera,()=>undefined,.016);assert.equal(f.layer.group.children.length,0);
    assert.throws(()=>f.sync(-1),/render delta/);
    f.material.addEventListener('dispose',()=>disposed++);f.texture.addEventListener('dispose',()=>disposed++);
  }finally{f.layer.dispose();f.layer.dispose();}
  assert.equal(disposed,3);
});
