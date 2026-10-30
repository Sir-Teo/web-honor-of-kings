import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {build} from 'esbuild';
const compiled=await build({entryPoints:['src/native-roster-model.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {createNativeRosterModel}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const index=JSON.parse(await readFile('public/assets/native/full-roster/index.json','utf8'));
function construct(data){
 const materials=new Map(data.renderers.map(r=>[r.id,r.materials.map(()=>new THREE.MeshBasicMaterial())]));
 const built=createNativeRosterModel(data,materials);
 return {actor:built.root,nodes:built.nodes,meshes:data.renderers.map(r=>built.meshes.get(r.id))};
}
for(const entry of index.models){
 const data=JSON.parse(await readFile('public'+entry.url,'utf8'));
 test(`${entry.id}: each renderer preserves native skinning and static TRS under actor and shared-bone motion`,()=>{
  const{actor,nodes,meshes}=construct(data);actor.position.set(7,2,-9);actor.rotation.set(.11,.73,-.09);actor.scale.set(1.1,.9,1.2);
  // Change one actual shared source bone; every renderer referencing it must see
  // the same pose while preserving its own original bone-index and bind arrays.
  const influenced=data.renderers.find(r=>r.kind==='skinned');const changed=influenced.bones[Math.min(3,influenced.bones.length-1)];nodes[changed].rotation.y+=.17;nodes[changed].position.x+=.02;actor.updateMatrixWorld(true);
  const sourceWorld=new Map();
  function expectedWorld(i){
   if(!sourceWorld.has(i)){
    const n=data.nodes[i];const p=new THREE.Vector3().fromArray(n.position);const q=new THREE.Quaternion().fromArray(n.quaternion);const s=new THREE.Vector3().fromArray(n.scale);
    if(i===changed){p.copy(nodes[i].position);q.copy(nodes[i].quaternion);}
    const local=new THREE.Matrix4().compose(p,q,s);sourceWorld.set(i,(n.parent>=0?expectedWorld(n.parent):actor.matrixWorld).clone().multiply(local));
   }
   return sourceWorld.get(i);
  }
  for(let ri=0;ri<data.renderers.length;ri++){
   const r=data.renderers[ri],mesh=meshes[ri];assert.equal(mesh.parent,nodes[r.meshNode]);
   assert.equal(mesh.visible,r.enabled);
   assert.deepEqual(mesh.geometry.groups,r.submeshes.map(({start,count,materialIndex})=>({start,count,materialIndex})));
   assert.equal(!!mesh.geometry.getAttribute('normal'),r.normals!==null);
   for(let ni=0;ni<data.nodes.length;ni++)assert.equal(nodes[ni].visible,data.nodes[ni].active);
   if(r.kind==='skinned')for(let b=0;b<r.bones.length;b++)assert.equal(mesh.skeleton.bones[b],nodes[r.bones[b]],'Renderers share exact node objects rather than duplicate full rigs');
   for(let vi=0;vi<r.positions.length/3;vi++){
    const p=new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,vi);let expected;
    if(r.kind==='skinned'){
     expected=new THREE.Vector3();
     for(let k=0;k<4;k++){
      const weight=r.skinWeights[vi*4+k];if(!weight)continue;const b=r.skinIndices[vi*4+k];const bind=new THREE.Matrix4().fromArray(r.bindPoses,b*16);expected.addScaledVector(p.clone().applyMatrix4(bind).applyMatrix4(expectedWorld(r.bones[b])),weight);
     }
     const actual=mesh.applyBoneTransform(vi,p.clone()).applyMatrix4(mesh.matrixWorld);assert.ok(actual.distanceTo(expected)<2e-5,`${r.id} vertex${vi} skin residual${actual.distanceTo(expected)}`);
    }else{
     expected=p.clone().applyMatrix4(expectedWorld(r.meshNode));const actual=p.clone().applyMatrix4(mesh.matrixWorld);assert.ok(actual.distanceTo(expected)<1e-10,`${r.id} static vertex${vi} TRS residual${actual.distanceTo(expected)}`);
    }
   }
  }
 });
}
