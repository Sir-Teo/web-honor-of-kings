import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url));
const p=JSON.parse(read('public/reference/native-lighting/tutorial-hero-pose.json'));
const pose=p.derivedNativeGetterOutputs.poses;
const close=(a,b,t=4e-7)=>{assert.equal(a.length,b.length);a.forEach((x,i)=>assert.ok(Math.abs(x-b[i])<t,`${i}: ${x} != ${b[i]}`));};

test('tutorial hero owner/renderer share exact observed hierarchy and complete ancestor chain',()=>{
  const o=p.observation;assert.equal(o.gameObject,'0x71227cdd60');assert.equal(o.nativeTransform,'0x71227cde10');
  assert.equal(o.renderer.address,'0x71227ce460');assert.equal(o.renderer.parent,o.chainChildToRoot[0].index);
  assert.deepEqual(o.chainChildToRoot.map(x=>[x.index,x.parent]),[[1,0],[0,-1]]);
  close(o.chainChildToRoot[0].position,[0,0,0]);close(o.chainChildToRoot[0].quaternion,[0,0,0,1]);
  assert.match(p.scope,/tutorial/);assert.ok(p.limits.some(x=>/not a normal-PvP/.test(x)));
});

test('native hierarchy matrix fixture includes actor orientation and source mesh import rotation',()=>{
  let world=new THREE.Matrix4();
  for(const n of [...p.observation.chainChildToRoot].reverse())world.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...n.position),new THREE.Quaternion(...n.quaternion),new THREE.Vector3(...n.scale)));
  close(world.elements,pose.model.matrix.values);
  const b=p.observation.renderer;world.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...b.position),new THREE.Quaternion(...b.quaternion),new THREE.Vector3(...b.scale)));
  close(world.elements,pose.renderer.matrix.values);
  close(pose.renderer.matrix.values.slice(12,15),pose.model.position.values.slice(0,3));
  assert.deepEqual(pose.model.position.bits.slice(0,3),[3260489401,0,3260510373]);
});

test('X-reflected browser hierarchy reproduces native body world matrix without double import rotation',()=>{
  const C=new THREE.Matrix4().makeScale(-1,1,1),world=new THREE.Matrix4();
  for(const n of [...p.observation.chainChildToRoot].reverse())world.multiply(new THREE.Matrix4().compose(new THREE.Vector3(-n.position[0],n.position[1],n.position[2]),new THREE.Quaternion(n.quaternion[0],-n.quaternion[1],-n.quaternion[2],n.quaternion[3]),new THREE.Vector3(...n.scale)));
  const n=p.browserComparison.retainedRigMeshNode;
  world.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...n.position),new THREE.Quaternion(...n.quaternion),new THREE.Vector3(...n.scale)));
  close(world.elements,C.clone().multiply(new THREE.Matrix4().fromArray(pose.renderer.matrix.values)).multiply(C).elements);
  assert.ok(Math.abs(pose.model.unityYawDegrees-45.72932879646876)<1e-9);
  assert.equal(p.browserComparison.xReflectedYawDegrees,-pose.model.unityYawDegrees);
});

test('retained asset and passive code/read fixtures retain exact hashes and qualifications',()=>{
  assert.equal(createHash('sha256').update(read('public/assets/native/heroes/hou-yi.rig.json')).digest('hex'),p.browserComparison.retainedRigSha256);
  assert.equal(p.browserComparison.retainedBindPoseCount,p.browserComparison.retainedBoneCount);
  assert.ok(p.sourceCodeChecks.every(x=>x.liveEqualsSource));
  for(const c of p.captures){assert.equal(createHash('sha256').update(Buffer.from(c.bytesHex,'hex')).digest('hex'),c.receipt.sha256);assert.equal(c.receipt.pid,3236);}
  assert.match(p.derivedNativeGetterOutputs.authority,/Host-only/);
  assert.ok(p.limits.some(x=>/not a captured GPU/.test(x)));
});
