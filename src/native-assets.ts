import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import {loadNativeMeshText} from './native-mesh-transport';
import { matchNativeFoliageLightmap, nativeUv1ForObjGroup, NATIVE_HIGH_FOLIAGE_SHADER, type NativeLightmapEntry } from './native-lightmap-mapper';

export interface UnityTransform {
  m_LocalPosition: { x: number; y: number; z: number };
  m_LocalRotation: { x: number; y: number; z: number; w: number };
  m_LocalScale: { x: number; y: number; z: number };
}
interface NativeTexture {
  slot: string; file: string;
  scale: { x: number; y: number }; offset: { x: number; y: number };
}
interface NativeMaterial {
  textures: NativeTexture[];
  shader?: { m_FileID: number; m_PathID: string };
  floats?: Record<string, number>;
  colors?: Record<string, { r: number; g: number; b: number; a: number }>;
  data?: { m_SavedProperties: { m_Floats: [string, number][]; m_Colors: [string, { r: number; g: number; b: number; a: number }][] } };
}
interface NativeMapObject {
  name: string; file: string; materials: string[];
  instance_name?: string; vertex_count?: number;
  source?: { file_key: string; file_sha256: string; path_id: string };
  attributes?: { file: string; sha256: string };
  enabled?: boolean;
  transform_chain: { name: string; position: UnityTransform['m_LocalPosition']; rotation: UnityTransform['m_LocalRotation']; scale: UnityTransform['m_LocalScale'] }[];
}
export interface NativeMapManifest {
  variant: string; objects: NativeMapObject[]; materials: Record<string, NativeMaterial>; limits: string[];
}
interface NativeLightmapTexture {
  file: string; sha256: string;
  textureSettings: { m_FilterMode: number; m_WrapU: number; m_WrapV: number };
}
interface NativeHighLightmaps {
  source: { fileKey: string; pathId: string; sha256: string };
  referenceProof: { status: string; ordinal: number; path: string; sha256: string };
  entries: NativeLightmapEntry[]; textures: Record<string, NativeLightmapTexture>;
}
interface NativeMeshChannels {
  vertex_count: number;
  source: { file_key: string; file_sha256: string; path_id: string };
  channels: { uv1?: number[] };
}

/** Bound image/mesh work, stop scheduling after failure or cancellation, and
 * settle in-flight ownership before the scene's shared cleanup runs. */
async function nativeAssetWorkers<T>(items:readonly T[],visit:(item:T)=>Promise<void>,signal?:AbortSignal){
  let next=0,failed=false;
  const workers=await Promise.allSettled(Array.from({length:Math.min(6,items.length)},async()=>{
    while(!failed&&next<items.length){
      try{signal?.throwIfAborted();await visit(items[next++]);}
      catch(error){failed=true;throw error;}
    }
  }));
  const error=workers.find(result=>result.status==='rejected');
  if(error?.status==='rejected')throw error.reason;
  signal?.throwIfAborted();
}

/** HIGH's captured foliage program operates on encoded RGB: A + (L*2-1).
 * NoColorSpace samplers preserve that arithmetic. Its native fragment emits
 * those values directly in the Gamma player, so this material alone bypasses
 * Three's output transfer and tone mapper. Other shader globals remain pending. */
export function nativeFoliageLightmapMaterial(source: THREE.MeshBasicMaterial, lightmap: THREE.Texture, entry: NativeLightmapEntry) {
  const material = source.clone();
  if (!source.map) throw new Error('Native foliage correction requires its exact albedo');
  material.map = source.map.clone(); material.map.colorSpace = THREE.NoColorSpace; material.map.needsUpdate = true;
  material.toneMapped = false;
  material.userData.nativeExtraTextures = [lightmap];
  material.userData.nativeAdditiveLightmap = { shaderFileKey: NATIVE_HIGH_FOLIAGE_SHADER, instanceName: entry.objectName, textureIdentity: entry.textureIdentity, st: entry.lightmapST,
    referenceProof: '/reference/native-lighting/artist-reference-proof.json', limits: 'Captured additive layer only; runtime fog, exposure, masks and other globals remain pending.' };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.nativeLightmap = { value: lightmap };
    const st = entry.lightmapST;
    shader.uniforms.nativeLightmapST = { value: new THREE.Vector4(st.x, st.y, st.z, st.w) };
    shader.vertexShader = 'attribute vec2 nativeUv1;\nvarying vec2 vNativeLightmapUv;\nuniform vec4 nativeLightmapST;\n' + shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvNativeLightmapUv = nativeUv1 * nativeLightmapST.xy + nativeLightmapST.zw;');
    shader.fragmentShader = 'uniform sampler2D nativeLightmap;\nvarying vec2 vNativeLightmapUv;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb += texture2D(nativeLightmap, vNativeLightmapUv).rgb * 2.0 - 1.0;')
      .replace('#include <colorspace_fragment>', '// Native Gamma-domain foliage output: no additional transfer.');
  };
  material.customProgramCacheKey = () => 'native-high-foliage-additive-gamma-v1';
  return material;
}

const nativeWrap = (value: number) => {
  if (value === 0) return THREE.RepeatWrapping;
  if (value === 1) return THREE.ClampToEdgeWrapping;
  if (value === 2) return THREE.MirroredRepeatWrapping;
  throw new Error(`Unsupported native lightmap wrap mode ${value}`);
};
async function nativeJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  signal?.throwIfAborted();
  const response = await fetch(url, {signal}); if (!response.ok) throw new Error(`Native source ${url}: ${response.status}`);
  return await response.json() as T;
}

/** UnityPy's OBJ export mirrors local X and reverses winding. Conjugate all
 * original Unity transforms by that same reflection; never infer placement
 * from object names or texture pixels. */
export function unityObjMatrix(transform: UnityTransform): THREE.Matrix4 {
  const p = transform.m_LocalPosition, q = transform.m_LocalRotation, s = transform.m_LocalScale;
  return new THREE.Matrix4().compose(new THREE.Vector3(-p.x, p.y, p.z),
    new THREE.Quaternion(q.x, -q.y, -q.z, q.w), new THREE.Vector3(s.x, s.y, s.z));
}


/** OBJ material labels are shared-mesh export labels, not per-instance
 * overrides. Native MeshRenderer material slots are authoritative. */
export function nativeMaterialSlots(objectName: string, instanceSlots: string[], exportedNames: string[]) {
  const match = /_(\d+)$/.exec(objectName);
  if (match) {
    const first = Number(match[1]);
    const slots = exportedNames.map((_, offset) => instanceSlots[first + offset]);
    if (slots.some((slot) => !slot)) throw new Error(`Native submesh material slot out of range on ${objectName}`);
    return slots;
  }
  // Older exporters may omit numbered groups. Only an exact unique binding
  // can resolve those; never borrow a similarly named material globally.
  return exportedNames.map((name) => {
    const matches = instanceSlots.filter((slot) => slot === name || slot.slice(0, -17) === name);
    if (matches.length !== 1) throw new Error(`Unresolved native material ${name} on ${objectName}`);
    return matches[0];
  });
}

function disposeNativeResources(group: THREE.Object3D, ownedMaterials: Iterable<THREE.Material>, ownedTextures: Iterable<THREE.Texture>) {
  const textures = new Set<THREE.Texture>(ownedTextures);
  const materials = new Set<THREE.Material>(ownedMaterials);
  const geometries = new Set<THREE.BufferGeometry>();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose();
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
    }
  });
  for (const material of materials) {
    if ('map' in material && material.map instanceof THREE.Texture) textures.add(material.map);
    for (const texture of material.userData.nativeExtraTextures ?? []) if (texture instanceof THREE.Texture) textures.add(texture);
  }
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}

export function disposeNativeObject(group: THREE.Object3D) {
  disposeNativeResources(group, [], []);
}

/** Source geometry and diffuse bindings. Native SH, water, grass, visibility,
 * and shadow shaders are pending; this deliberately uses an unlit inspection
 * material so invented lighting cannot conceal a bad atlas/UV association. */
export async function loadNativeScene(base: string, onProgress?: (loaded: number, total: number) => void, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const response = await fetch(`${base}manifest.json`, {signal});
  if (!response.ok) throw new Error(`Native map manifest: ${response.status}`);
  const manifest = await response.json() as NativeMapManifest;
  signal?.throwIfAborted();
  const group = new THREE.Group(); group.name = manifest.variant;
  const textureLoader = new THREE.TextureLoader();
  const textures = new Map<string, Promise<THREE.Texture>>();
  const materials = new Map<string, THREE.Material>();
  const correctedMaterials = new Set<THREE.Material>();
  const extraTextures = new Set<THREE.Texture>();
  const rawObjects = new Map<string, Promise<string>>();
  const loadRawObject = (file: string) => {
    if (!rawObjects.has(file)) rawObjects.set(file, loadNativeMeshText(base + file, signal));
    return rawObjects.get(file)!;
  };
  const channels = new Map<string, Promise<NativeMeshChannels>>();
  const lightmapTextures = new Map<string, Promise<THREE.Texture>>();
  let highLighting: NativeHighLightmaps | undefined;
  const highFoliageMaterials = new Set<string>();
  let lightingBase = '';
  try {
    if (manifest.variant === 'packaged static scene 180d2e4ecac9edbb') {
      lightingBase = new URL('../lighting-high/', new URL(base, globalThis.location?.href ?? 'http://localhost/')).href;
      highLighting = await nativeJson<NativeHighLightmaps>(lightingBase + 'manifest.json', signal);
      const proof = await nativeJson<{ status: string; ordinal5: { fileKey: string; pathId: string; sourceSha256: string } }>(highLighting.referenceProof.path, signal);
      if (proof.status !== 'verified' || highLighting.referenceProof.ordinal !== 5 || proof.ordinal5.fileKey !== highLighting.source.fileKey || proof.ordinal5.pathId !== highLighting.source.pathId || proof.ordinal5.sourceSha256 !== highLighting.source.sha256) throw new Error('Native HIGH lightmap reference proof mismatch');
      const shaders = await nativeJson<{ shaders: { file_key: string; path_id: string; materials: string[] }[] }>(base + 'shaders/manifest.json', signal);
      const shader = shaders.shaders.find((record) => record.file_key === NATIVE_HIGH_FOLIAGE_SHADER);
      if (!shader || shader.path_id !== '-7202594480069842405') throw new Error('Native HIGH foliage shader identity mismatch');
      for (const name of shader.materials) {
        if (manifest.materials[name]?.shader?.m_PathID !== shader.path_id) throw new Error('Native HIGH foliage material/shader mismatch');
        highFoliageMaterials.add(name);
      }
    }
    const materialRows=Object.entries(manifest.materials).map(([name,record])=>({name,record,
      binding:record.textures.find(entry=>['_AlbedoMap','_MainTex','_BaseMap'].includes(entry.slot))}));
    const imageFiles=[...new Set(materialRows.flatMap(({binding})=>binding?.file?[binding.file]:[]))];
    await nativeAssetWorkers(imageFiles,async file=>{
      const source=textureLoader.loadAsync(base+file);textures.set(file,source);await source;
    },signal);
    // Construct in source order: asynchronous image completion must not change
    // material ordering. Each binding still owns its UV scale/offset clone.
    for(const{name,record,binding}of materialRows){
      signal?.throwIfAborted();
      let map: THREE.Texture | null = null;
      if (binding?.file) {
        // Each material retains its own UV scale/offset; share the source image.
        const source = await textures.get(binding.file)!;
        signal?.throwIfAborted();
        map = source.clone(); map.colorSpace = THREE.SRGBColorSpace;
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.repeat.set(binding.scale.x, binding.scale.y); map.offset.set(binding.offset.x, binding.offset.y);
        map.needsUpdate = true;
      }
      const floats = new Map(Object.entries(record.floats ?? {}));
      // Native HIGH/LOD2 foliage fragment GLSL discards albedo.a < .23.
      // Source program/path identities are retained in map-high/shaders.
      const nativeFoliageCutoff = ['-7202594480069842405', '-8230692221127014146'].includes(record.shader?.m_PathID ?? '') ? .230000004 : undefined;
      const cutoff = nativeFoliageCutoff ?? floats.get('_Cutoff') ?? floats.get('_AlphaCutoff');
      const cull = floats.get('_Cull');
      const side = cull === 2 ? THREE.FrontSide : cull === 1 ? THREE.BackSide : THREE.DoubleSide;
      const tint = record.colors?._Color;
      const gradient = !!record.colors?._DownColor && !!record.colors?._TopColor;
      materials.set(name, new THREE.MeshBasicMaterial({ map, color: tint ? new THREE.Color(tint.r, tint.g, tint.b) : map || gradient ? 0xffffff : 0x8c8c8c, vertexColors: gradient,
        side, alphaTest: cutoff ?? 0 }));
    }
    const loader = new OBJLoader();
    let completed = 0;
    await nativeAssetWorkers(manifest.objects,async record=>{
      const lightEntry = highLighting && record.instance_name && record.materials.some((name) => highFoliageMaterials.has(name))
        ? matchNativeFoliageLightmap(NATIVE_HIGH_FOLIAGE_SHADER, record.instance_name, highLighting.entries) : undefined;
      // Shared meshes may have dozens of scene instances. Coalesce their
      // request while parsing a separate mutable geometry for each instance.
      let rawObject: string, nativeChannels: NativeMeshChannels | undefined, correctionTexture: THREE.Texture | undefined;
      if (lightEntry) {
        if (!record.attributes || !record.source || !record.vertex_count) throw new Error('Native HIGH foliage has no exact UV1 source');
        if (!channels.has(record.attributes.file)) channels.set(record.attributes.file, nativeJson<NativeMeshChannels>(base + record.attributes.file, signal));
        [rawObject, nativeChannels] = await Promise.all([loadRawObject(record.file), channels.get(record.attributes.file)!]);
        if (nativeChannels.vertex_count !== record.vertex_count || nativeChannels.source.file_key !== record.source.file_key || nativeChannels.source.file_sha256 !== record.source.file_sha256 || nativeChannels.source.path_id !== record.source.path_id || !nativeChannels.channels.uv1) throw new Error('Native HIGH foliage UV1 source mismatch');
        const textureRecord = highLighting!.textures[lightEntry.textureIdentity]; if (!textureRecord) throw new Error('Native HIGH lightmap texture identity missing');
        if (!lightmapTextures.has(lightEntry.textureIdentity)) lightmapTextures.set(lightEntry.textureIdentity, textureLoader.loadAsync(lightingBase + textureRecord.file).then((texture) => {
          texture.colorSpace = THREE.NoColorSpace; texture.generateMipmaps = false;
          texture.minFilter = texture.magFilter = textureRecord.textureSettings.m_FilterMode === 0 ? THREE.NearestFilter : THREE.LinearFilter;
          texture.wrapS = nativeWrap(textureRecord.textureSettings.m_WrapU); texture.wrapT = nativeWrap(textureRecord.textureSettings.m_WrapV);
          texture.needsUpdate = true; extraTextures.add(texture); return texture;
        }));
        correctionTexture = await lightmapTextures.get(lightEntry.textureIdentity)!;
      } else rawObject = await loadRawObject(record.file);
      signal?.throwIfAborted();
      const object = loader.parse(rawObject);
      // Own parsed resources before transform/material validation can fail.
      group.add(object);
      object.name = record.name; object.visible = record.enabled !== false;
      const world = new THREE.Matrix4();
      for (const ancestor of [...record.transform_chain].reverse()) world.multiply(unityObjMatrix({ m_LocalPosition: ancestor.position, m_LocalRotation: ancestor.rotation, m_LocalScale: ancestor.scale }));
      object.applyMatrix4(world); object.updateMatrixWorld(true);
      object.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const originals = Array.isArray(child.material) ? child.material : [child.material];
        const instanceSlots = nativeMaterialSlots(child.name, record.materials, originals.map((material) => material.name));
        const correctedSlots = instanceSlots.map((name) => !!lightEntry && highFoliageMaterials.has(name));
        if (correctedSlots.some(Boolean)) {
          if (!nativeChannels?.channels.uv1 || rawObject === undefined) throw new Error('Native HIGH foliage corner mapping unavailable');
          child.geometry.setAttribute('nativeUv1', new THREE.Float32BufferAttribute(nativeUv1ForObjGroup(rawObject, child.name, nativeChannels.vertex_count, nativeChannels.channels.uv1, child.geometry.getAttribute('position').array), 2));
        }
        const gradientName = instanceSlots.find((name) => manifest.materials[name].colors?._DownColor && manifest.materials[name].colors?._TopColor);
        if (gradientName) {
          const colors = manifest.materials[gradientName].colors!, low = colors._DownColor, high = colors._TopColor;
          const uv = child.geometry.getAttribute('uv');
          const color = new Float32Array(uv.count * 3);
          for (let vertex = 0; vertex < uv.count; vertex++) {
            const t = uv.getY(vertex);
            color[vertex * 3] = low.r + (high.r - low.r) * t;
            color[vertex * 3 + 1] = low.g + (high.g - low.g) * t;
            color[vertex * 3 + 2] = low.b + (high.b - low.b) * t;
          }
          child.geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
        }
        const terrainName = instanceSlots.find((name) => manifest.materials[name].colors?._offside);
        if (terrainName) {
          // Exact native vertex GLSL: UV = ((worldXZ + offside.xy)
          // * offside.z) / offside.w + .5. OBJ UV0 is not this shader's input.
          const offside = manifest.materials[terrainName].colors!._offside;
          const positions = child.geometry.getAttribute('position');
          const uv = new Float32Array(positions.count * 2), point = new THREE.Vector3();
          for (let vertex = 0; vertex < positions.count; vertex++) {
            point.fromBufferAttribute(positions, vertex).applyMatrix4(child.matrixWorld);
            uv[vertex * 2] = ((-point.x + offside.r) * offside.b) / offside.a + .5;
            uv[vertex * 2 + 1] = ((point.z + offside.g) * offside.b) / offside.a + .5;
          }
          child.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        }
        const resolved = originals.map((material, index) => {
          const result = materials.get(instanceSlots[index]);
          if (!result) throw new Error(`Unresolved native material ${material.name} on ${record.name}`);
          if (correctedSlots[index]) {
            if (!(result instanceof THREE.MeshBasicMaterial) || !lightEntry || !correctionTexture) throw new Error('Native foliage material binding mismatch');
            const corrected = nativeFoliageLightmapMaterial(result, correctionTexture, lightEntry); correctedMaterials.add(corrected); return corrected;
          }
          return result;
        });
        originals.forEach(material => material.dispose());
        child.material = Array.isArray(child.material) ? resolved : resolved[0];
      });
      onProgress?.(++completed, manifest.objects.length);
    },signal);
    // TextureLoader's source textures are separate from the material clones.
    for (const source of textures.values()) (await source).dispose();
    const retainedMaterials = new Set<THREE.Material>();
    group.traverse((object) => { if (object instanceof THREE.Mesh) for (const material of Array.isArray(object.material) ? object.material : [object.material]) retainedMaterials.add(material); });
    for (const material of materials.values()) if (!retainedMaterials.has(material)) {
      if ('map' in material && material.map instanceof THREE.Texture) material.map.dispose();
      material.dispose();
    }
    group.updateMatrixWorld(true);
    const bounds = new THREE.Box3();
    // These sixteen source-associated terrain chunks define the playable
    // ground extent. A sky dome must not determine camera framing.
    for (const child of group.children) {
      if (/^TerrainPlane_T_[1-4]_[1-4]$/.test(child.name)) bounds.union(new THREE.Box3().setFromObject(child));
    }
    if (bounds.isEmpty()) bounds.setFromObject(group);
    return { group, manifest, bounds };
  } catch (error) {
    const sources = await Promise.allSettled([...textures.values(), ...lightmapTextures.values()]);
    disposeNativeResources(group, [...materials.values(), ...correctedMaterials],
      [...extraTextures, ...sources.flatMap(source => source.status === 'fulfilled' ? [source.value] : [])]);
    throw error;
  }
}

export const loadNativeMap = (onProgress?: (loaded: number, total: number) => void, variant: 'low' | 'high' = 'low', signal?: AbortSignal) => loadNativeScene(variant === 'high' ? '/assets/native/map-high/' : '/assets/native/map-full/', onProgress, signal);
