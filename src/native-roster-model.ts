import * as THREE from 'three';
import { disposeNativeObject } from './native-assets';
import { createNativeShadowMaterial, nativeShadowBinding } from './native-shadow-material';

interface NativeModelNode {
  id: string; fileKey: string; name: string; parent: number; active: boolean;
  position: number[]; quaternion: number[]; scale: number[];
}
interface NativeModelMaterial {
  name: string;
  source: { sha256: string };
  textures: { slot: string; url: string; scale: { x: number; y: number }; offset: { x: number; y: number } }[];
  shader: { name: string };
}
export interface NativeModelRenderer {
  id: string; kind: 'skinned' | 'static'; enabled: boolean; meshNode: number;
  sourceRenderer: { sha256: string };
  positions: number[]; normals: number[] | null; uv: number[]; indices: number[]; colors?: number[] | null;
  materials: NativeModelMaterial[]; submeshes: { start: number; count: number; materialIndex: number }[];
  bones?: number[]; bindPoses?: number[]; skinIndices?: number[]; skinWeights?: number[];
}
export interface NativeRosterClip {
  name: string; url?: string; sha256: string; duration?: number; supportedTransformBinding: boolean;
  unsupportedPropertyTrackCount: number;
  animationOwner: { rootNode: number; rootTransformId: string; rootTransformFileKey: string };
  pathValidation: { unboundTransformTracks: unknown[] };
}
export interface NativeRosterModel {
  schemaVersion: number; id: string; nativeHeroId: number; name: string;
  aliasConfigIds: number[]; rootNode: number; nodes: NativeModelNode[];
  renderers: NativeModelRenderer[]; clips: NativeRosterClip[]; limits: string[];
}
export interface NativeRosterIndex {
  apkVersion: string;
  models: { id: string; nativeHeroId: number; name: string; url: string; sha256: string; nodes: number; renderers: number }[];
}

/** One source hierarchy shared by every renderer, with independent source bind
 * poses and submesh slots. Saved-pose residuals are deliberately not corrected. */
export function createNativeRosterModel(data: NativeRosterModel, materials: ReadonlyMap<string, THREE.Material[]>) {
  if (data.schemaVersion !== 1 || !data.nodes[data.rootNode] || data.nodes[data.rootNode].parent !== -1)
    throw new Error(`Invalid native model root ${data.id}`);
  const root = new THREE.Group(); root.name = `${data.id}-native-model`;
  const nodes = data.nodes.map((source, index) => {
    const visited = new Set<number>(); let current = index;
    while (current !== -1) {
      if (visited.has(current) || !data.nodes[current]) throw new Error(`Invalid native parent chain ${data.id}:${index}`);
      visited.add(current); current = data.nodes[current].parent;
    }
    if (!visited.has(data.rootNode)) throw new Error(`Disconnected native node ${data.id}:${index}`);
    if (typeof source.active !== 'boolean') throw new Error(`Unbound native active state ${data.id}:${index}`);
    const node = new THREE.Bone(); node.name = source.name; node.visible = source.active;
    node.userData.nativePathId = source.id; node.userData.nativeFileKey = source.fileKey;
    node.position.fromArray(source.position); node.quaternion.fromArray(source.quaternion); node.scale.fromArray(source.scale);
    return node;
  });
  data.nodes.forEach((source, index) => (source.parent < 0 ? root : nodes[source.parent]).add(nodes[index]));
  root.userData.nativeAnimationRootPathId = data.nodes[data.rootNode].id;
  root.userData.nativeAnimationRootFileKey = data.nodes[data.rootNode].fileKey;
  root.updateMatrixWorld(true);
  const meshes = new Map<string, THREE.Mesh>();
  for (const source of data.renderers) {
    const slots = materials.get(source.id);
    if (!slots || slots.length !== source.materials.length || !nodes[source.meshNode]) throw new Error(`Unbound native renderer ${source.id}`);
    if (typeof source.enabled !== 'boolean') throw new Error(`Unbound native renderer enabled state ${source.id}`);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(source.positions, 3));
    if (source.normals) geometry.setAttribute('normal', new THREE.Float32BufferAttribute(source.normals, 3));
    if (source.uv.length) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(source.uv, 2));
    if (source.colors) {
      const width = source.colors.length / (source.positions.length / 3);
      if (width !== 3 && width !== 4) throw new Error(`Invalid native color channel ${source.id}`);
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(source.colors, width));
    }
    geometry.setIndex(source.indices);
    for (const group of source.submeshes) {
      if (group.start < 0 || group.count < 0 || group.start + group.count > source.indices.length || !slots[group.materialIndex])
        throw new Error(`Invalid native submesh ${source.id}`);
      geometry.addGroup(group.start, group.count, group.materialIndex);
    }
    let mesh: THREE.Mesh;
    if (source.kind === 'skinned') {
      if (!source.bones || !source.bindPoses || !source.skinIndices || !source.skinWeights ||
        source.bindPoses.length !== source.bones.length * 16 || source.bones.some(index => !nodes[index]))
        throw new Error(`Invalid native skin ${source.id}`);
      geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(source.skinIndices, 4));
      geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(source.skinWeights, 4));
      const skin = new THREE.SkinnedMesh(geometry, slots);
      nodes[source.meshNode].add(skin); root.updateMatrixWorld(true);
      const world = skin.matrixWorld.clone(), inverseWorld = world.clone().invert();
      const inverses = source.bones.map((_, index) => new THREE.Matrix4().fromArray(source.bindPoses!, index * 16).multiply(inverseWorld));
      skin.bind(new THREE.Skeleton(source.bones.map(index => nodes[index]), inverses), world);
      skin.frustumCulled = false;
      mesh = skin;
    } else if (source.kind === 'static') {
      mesh = new THREE.Mesh(geometry, slots); nodes[source.meshNode].add(mesh);
    } else throw new Error(`Unsupported native renderer kind ${source.id}`);
    mesh.name = source.id; mesh.visible = source.enabled;
    // Animated skins and ground-projected shaders need dynamic native bounds;
    // those are not reconstructed by saved mesh bounds in this inspector.
    mesh.frustumCulled = false;
    mesh.userData.nativeRendererId = source.id;
    meshes.set(source.id, mesh);
  }
  root.updateMatrixWorld(true);
  return { root, nodes, meshes };
}

/** Diffuse inspection for skins and the source-bound ordinary shadow pass.
 * Other unsupported static shaders stay visibly wireframe. */
export async function loadNativeRosterModel(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Native model ${response.status}: ${url}`);
  const data = await response.json() as NativeRosterModel;
  const materials = new Map<string, THREE.Material[]>();
  const warnings = new Set<string>();
  try {
    for (const renderer of data.renderers) {
      const slots: THREE.Material[] = []; materials.set(renderer.id, slots);
      for (const source of renderer.materials) {
        if (renderer.kind === 'static') {
          const shadow = nativeShadowBinding(renderer.id, renderer.sourceRenderer.sha256, source.source.sha256);
          if (shadow) {
            const texture = await new THREE.TextureLoader().loadAsync(shadow.textureUrl);
            slots.push(createNativeShadowMaterial(texture, shadow));
            warnings.add('Static shadows use the captured Gamma Alpha_Multiply pass and source-proved white COLOR0 default; runtime overrides remain separate.');
            continue;
          }
          const material = new THREE.MeshBasicMaterial({ wireframe: true, color: 0x84b4d0, side: THREE.DoubleSide });
          material.userData.nativeWireframeOnly = true; slots.push(material);
          warnings.add(`Static ${source.shader.name}: wireframe preview; source shader/default vertex-color binding unimplemented.`);
          continue;
        }
        const binding = source.textures.find(texture => texture.slot === '_MainTex');
        if (!binding) throw new Error(`Unbound native diffuse texture ${source.name}`);
        const texture = await new THREE.TextureLoader().loadAsync(binding.url);
        texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(binding.scale.x, binding.scale.y); texture.offset.set(binding.offset.x, binding.offset.y);
        const material = new THREE.MeshBasicMaterial({ map: texture });
        material.userData.nativeDiffusePreview = true; slots.push(material);
        warnings.add('Skinned materials use diffuse inspection; native lighting, outline and translucent passes remain unimplemented.');
      }
    }
    const model = createNativeRosterModel(data, materials);
    return { ...model, data, warnings: [...warnings] };
  } catch (error) {
    const group = new THREE.Group();
    for (const slots of materials.values()) for (const material of slots) group.add(new THREE.Mesh(new THREE.BufferGeometry(), material));
    disposeNativeObject(group); throw error;
  }
}
