import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

interface RigNode { id: string; fileKey?: string; name: string; parent: number; position: number[]; quaternion: number[]; scale: number[] }
export interface RigData {
  hero: string; nodes: RigNode[]; meshNode: number; bones: number[]; bindPoses: number[];
  positions: number[]; normals: number[]; uv: number[]; indices: number[]; skinIndices: number[]; skinWeights: number[];
  validation: { maxRestMatrixIdentityError: number; maxRestVertexDisplacement: number };
}
/** Construct the exact recovered imported hierarchy and bind matrices. The
 * source rest-pose discrepancies stay intact; no auto-rebinding or guessed
 * skeletal corrections are applied. Animation binding is a separate step. */
export function loadNativeHero(id: string) {
  return loadNativeRig(`/assets/native/heroes/${id}.rig.json`, `/assets/native/heroes/${id}-MainTex.png`);
}
export async function loadNativeRig(rigUrl: string, textureUrl: string, uv?: { scale: { x: number; y: number }; offset: { x: number; y: number } }) {
  const response = await fetch(rigUrl);
  if (!response.ok) throw new Error(`Native rig ${rigUrl}: ${response.status}`);
  const data = await response.json() as RigData;
  const texture = await new THREE.TextureLoader().loadAsync(textureUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (uv) { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(uv.scale.x, uv.scale.y); texture.offset.set(uv.offset.x, uv.offset.y); }
  return createNativeHeroRig(data, new THREE.MeshBasicMaterial({ map: texture }));
}
export function createNativeHeroRig(data: RigData, material: THREE.Material) {
  const root = new THREE.Group(); root.name = `${data.hero}-native-prefab`;
  const nativeRoots = data.nodes.filter((node) => node.parent < 0);
  if (nativeRoots.length !== 1) throw new Error(`Ambiguous native prefab root for ${data.hero}`);
  root.userData.nativeAnimationRootPathId = nativeRoots[0].id;
  root.userData.nativeAnimationRootFileKey = nativeRoots[0].fileKey;
  const nodes = data.nodes.map((node) => {
    const bone = new THREE.Bone(); bone.name = node.name;
    bone.userData.nativePathId = node.id;
    bone.userData.nativeFileKey = node.fileKey;
    bone.position.fromArray(node.position); bone.quaternion.fromArray(node.quaternion); bone.scale.fromArray(node.scale);
    return bone;
  });
  data.nodes.forEach((node, index) => (node.parent < 0 ? root : nodes[node.parent]).add(nodes[index]));
  root.updateMatrixWorld(true);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(data.skinIndices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(data.skinWeights, 4));
  geometry.setIndex(data.indices);
  const mesh = new THREE.SkinnedMesh(geometry, material); mesh.name = `${data.hero}-native-mesh`;
  nodes[data.meshNode].add(mesh); root.updateMatrixWorld(true);
  const world = mesh.matrixWorld.clone(), inverseWorld = world.clone().invert();
  const inverses = data.bones.map((_, index) => new THREE.Matrix4().fromArray(data.bindPoses, index * 16).multiply(inverseWorld));
  const skeleton = new THREE.Skeleton(data.bones.map((index) => nodes[index]), inverses);
  mesh.bind(skeleton, world);
  // Saved-pose bounds do not contain all recovered clip poses. Until per-clip
  // bounds are exported, do not cull animated limbs against the rest sphere.
  mesh.frustumCulled = false;
  mesh.computeBoundingBox(); mesh.computeBoundingSphere();
  root.userData.nativeValidation = data.validation;
  return root;
}
export const cloneNativeHero = (prototype: THREE.Group) => clone(prototype) as THREE.Group;
