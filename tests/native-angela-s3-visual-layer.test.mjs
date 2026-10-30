import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';
const b=await build({stdin:{contents:"export * as THREE from 'three';export{Game}from'./src/game';export{NativeAngelaS3VisualLayer,placePreparedAngelaBeam,preparedAngelaBeamDrawMatrices}from'./src/native-angela-s3-visual-layer';export{prepareNativeAngelaS3FixtureGeometry}from'./src/native-angela-s3-fixture-geometry';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const{THREE,Game,NativeAngelaS3VisualLayer,placePreparedAngelaBeam,preparedAngelaBeamDrawMatrices,prepareNativeAngelaS3FixtureGeometry}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
test('prepared source beam follows the declared reflected browser pose and source forward offset once',()=>{
 const p=new Float32Array(24);p.set([2,3,4]);
 const identity=placePreparedAngelaBeam(p,{x:10,y:20,z:30},0);
 assert.deepEqual([...identity.slice(0,3)],[-8,23,34.5]);
 const turned=placePreparedAngelaBeam(p,{x:10,y:20,z:30},Math.PI/2);
 assert.deepEqual([...turned.slice(0,3)],[-14.5,23,32]);
 assert.throws(()=>placePreparedAngelaBeam([], {x:0,y:0,z:0},0),/eight-vertex/);
});
test('main-only visual lifetime filters active Angela beams and disposes per-beam geometry',()=>{
 const layer=new NativeAngelaS3VisualLayer(new THREE.ShaderMaterial(),new THREE.Texture()),camera=new THREE.PerspectiveCamera();
 const beam={kind:'beam',source:1,delay:.3,duration:3.3},other={...beam,source:2,delay:0};
 const args=[camera,id=>id===1,()=>({origin:new THREE.Vector3(1,2,3),yaw:0})];
 layer.sync([beam,other],...args);assert.equal(layer.activeCount,0);
 beam.delay=0;layer.sync([beam,other],...args);assert.equal(layer.activeCount,1);
 const mesh=layer.group.children[0],geometry=mesh.geometry;let released=0;geometry.addEventListener('dispose',()=>released++);
 assert.equal(mesh.matrixWorld.equals(new THREE.Matrix4()),true,'world source positions retain identity object transform');
 assert.equal(geometry.getAttribute('nativeParticleColor').normalized,true);
 assert.deepEqual([...geometry.getAttribute('nativeParticleColor').array.slice(0,4)],[255,234,223,198]);
 assert.deepEqual([...geometry.getAttribute('position').array], [...placePreparedAngelaBeam(prepareNativeAngelaS3FixtureGeometry().positions,{x:1,y:2,z:3},0)]);
 layer.sync([beam],...args);assert.equal(layer.group.children[0],mesh,'stable beam reuses its GPU geometry');
 beam.duration=0;layer.sync([beam],...args);assert.equal(layer.activeCount,0);assert.equal(released,1);
 layer.dispose();layer.dispose();assert.equal(released,1,'idempotent cleanup');
});

test('Game ultimate phase activates and releases the prepared main visual using actual area state',()=>{
 const game=new Game('angela');game.units=[game.player];game.waveScheduler={update:()=>[],nextBatchSeconds:Infinity};
 game.player.skillRanks[2]=1;assert.equal(game.castSkill(2),true);
 const layer=new NativeAngelaS3VisualLayer(new THREE.ShaderMaterial(),new THREE.Texture()),camera=new THREE.PerspectiveCamera();
 const sync=()=>{const state=game.renderState();layer.sync(state.areas,camera,id=>state.units.some(u=>u.id===id&&u.heroId==='angela'),()=>({origin:new THREE.Vector3(),yaw:0}));};
 sync();assert.equal(layer.activeCount,0,'source beam remains absent during the existing windup');
 for(let i=0;i<8;i++)game.update(.04);sync();assert.equal(layer.activeCount,1);
 for(let i=0;i<100;i++)game.update(.04);sync();assert.equal(layer.activeCount,0);
 layer.dispose();
});

test('world-baked source positions retain identity ObjectToWorld and reflect once in view projection',()=>{
 const vp=new THREE.Matrix4().makeTranslation(2,3,4),matrices=preparedAngelaBeamDrawMatrices(vp);
 assert.equal(matrices.objectToWorld.equals(new THREE.Matrix4()),true);
 const source=new THREE.Vector4(7,8,9,1),actual=source.clone().applyMatrix4(matrices.objectToWorld).applyMatrix4(matrices.viewProjection);
 const expected=new THREE.Vector4(-7,8,9,1).applyMatrix4(vp);
 assert.deepEqual(actual.toArray(),expected.toArray());
});
