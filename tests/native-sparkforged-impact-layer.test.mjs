import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {compileSimulation} from '../scripts/simulation.mjs';
const api=await compileSimulation("export*from'./native-sparkforged-impact-layer';export*from'./native-sparkforged-impact-profile';export*from'./native-sparkforged-impact-values';export*from'./native-angela-s3-material';");
const P=api.NATIVE_SPARKFORGED_IMPACT_PROFILE,sha=raw=>createHash('sha256').update(raw).digest('hex'),read=url=>readFileSync('public'+url);
function setup(){
  const material=new THREE.ShaderMaterial({uniforms:{hlslcc_mtx4x4unity_ObjectToWorld:{value:new Float32Array(16)},hlslcc_mtx4x4unity_MatrixVP:{value:new Float32Array(16)},_Time:{value:new THREE.Vector4()},_UVTime:{value:new THREE.Vector4()}}});
  material.userData.nativeProjectileVisual={};
  const texture=new THREE.Texture(),layer=new api.NativeSparkforgedImpactLayer(material,texture),camera=new THREE.PerspectiveCamera(30,1,.3,1000);
  const angle=42*Math.PI/180;camera.position.set(0,Math.sin(angle)*18,-Math.cos(angle)*18);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const target=new THREE.Object3D();target.position.x=6;
  const beam={sequence:7,sourceId:1,targetId:2,ageMs:0},queries=[];
  return{layer,texture,material,camera,target,beam,queries,sync:(dt=.016,beams=[beam],pitch=42)=>layer.sync(beams,camera,id=>{queries.push(id);return id===2?target:undefined;},dt,pitch)};
}
test('impact projection pins its own source texture/material and exact generated module inputs',()=>{
  const proof=JSON.parse(read(P.source.url)),manifest=JSON.parse(read(P.manifest.url));
  assert.equal(sha(read(P.source.url)),P.source.sha256);assert.equal(sha(read(P.manifest.url)),P.manifest.sha256);
  assert.equal(sha(read(P.material.texture.url)),P.material.texture.sha256);assert.equal(sha(read(P.material.variant.programUrl)),P.material.variant.programSha256);
  assert.equal(P.material.materialSource.identity,'09b7ea23fb5bd229:4579119006663583952');
  assert.equal(P.material.renderState.zTest,8);assert.deepEqual(P.material.savedUniforms._TintColor,[.501960813999176,.501960813999176,.501960813999176,.501960813999176]);
  assert.deepEqual(P.material.savedUniforms,manifest.material.savedUniforms);assert.deepEqual(P.sizeCoefficients,proof.modules.size.coefficients);
  assert.deepEqual(P.uv,proof.geometry.sourceAsset.selectedFields.m_CutoutMesh);assert.deepEqual(P.indices,proof.indexBuffer.selectedThreeQuadIndices);
  assert.deepEqual(P.bindOffsetLiteral,proof.placement.adjustmentControls[0].outputBindPosOffset);
  assert.equal(P.systemDurationSeconds,.10000000149011612);assert.equal(P.lifetimeSeconds,.20000000298023224);
  for(const row of proof.modules.currentValueControls){
    const age=Math.max(Math.fround(Math.fround(row.initialF32-row.remainingF32)/row.initialF32),0);
    const actual=api.nativeSparkforgedImpactValuesPrepared(P,age,row.inputPackedRgba);
    assert.equal(actual.size,row.size);assert.equal(actual.packedRgba,parseInt(row.color,16));
  }
});
test('one impact uses current recipient pose, native first age, deterministic isolated seed and paused buffers',()=>{
  const f=setup(),other=setup();try{
    f.sync(0);assert.equal(f.layer.activeCount,0);assert.equal(f.layer.inspect().length,0);
    f.sync();other.sync();assert.equal(f.layer.activeCount,1);assert.ok(f.queries.every(id=>id===f.beam.targetId));
    assert.equal(f.layer.inspect()[0].agePercent,8);
    const mesh=f.layer.group.children[0],position=mesh.geometry.getAttribute('position'),version=position.version;
    assert.deepEqual([...position.array],[...other.layer.group.children[0].geometry.getAttribute('position').array]);
    assert.ok([...position.array].filter((_,i)=>i%3===0).every(x=>x< -3),'Native positions must stay around reflected recipientX6');
    const state=f.layer.inspect();for(let i=0;i<30;i++)f.sync(0);
    assert.deepEqual(f.layer.inspect(),state);assert.equal(position.version,version);
    const before=position.getX(0);f.target.position.x+=2;f.sync(0);
    assert.ok(Math.abs(position.getX(0)-before+2)<1e-5);assert.equal(f.layer.inspect()[0].agePercent,8);
    mesh.onBeforeRender();assert.equal(f.material.uniformsNeedUpdate,true);
  }finally{f.layer.dispose();other.layer.dispose();}
});
test('ended impact keeps one tombstone until carrier removal and releases buffers exactly once',()=>{
  const f=setup();let disposed=0;try{
    f.sync();f.layer.group.children[0].geometry.addEventListener('dispose',()=>disposed++);
    for(let i=0;i<40;i++)f.sync();assert.equal(f.layer.activeCount,0);assert.equal(f.layer.group.children.length,0);
    assert.equal(f.layer.inspect().length,1);assert.equal(f.layer.inspect()[0].alive,false);assert.equal(disposed,1);
    f.sync(0,[]);assert.deepEqual(f.layer.inspect(),[]);
    f.layer.sync([{...f.beam,sequence:8}],f.camera,()=>undefined,.016,42);
    assert.equal(f.layer.activeCount,0);assert.equal(f.layer.inspect()[0].alive,false);
    f.sync(.016,[{...f.beam,sequence:8}]);assert.equal(f.layer.activeCount,0,'A missing receiver does not later rebirth the same impact');
    f.beam.ageMs=500;f.sync();assert.deepEqual(f.layer.inspect(),[],'Expired carrier cannot birth an impact');
    f.sync(.016,[f.beam],45);assert.equal(f.layer.activeCount,0);
    f.material.addEventListener('dispose',()=>disposed++);f.texture.addEventListener('dispose',()=>disposed++);
  }finally{f.layer.dispose();f.layer.dispose();}
  assert.equal(disposed,3);
});
test('shared program rejects a mismatched shader before issuing an asset request',async()=>{
  const fetch=globalThis.fetch;let calls=0;globalThis.fetch=()=>{calls++;throw new Error('Unexpected source fetch');};
  try{await assert.rejects(api.loadNativeSourceAdditiveAssets(P.material,'wrong shader'),/Shared native Additive source hash mismatch/);assert.equal(calls,0);}
  finally{globalThis.fetch=fetch;}
});
