import { loadNativeRig } from './native-hero';
import { loadNativeAnimationSet } from './native-animation';
import { disposeNativeObject } from './native-assets';

interface EntityIndex { entities: Record<string, { kind: string; manifest: string; rig?: string; animations?: string }> }
interface EntityScene {
  objects: { materials: string[] }[];
  materials: Record<string, { textures: { slot: string; file: string; scale: { x: number; y: number }; offset: { x: number; y: number } }[] }>;
}
let indexPromise: Promise<EntityIndex> | null = null;
export async function loadNativeSkinnedEntity(id: string) {
  const base = '/assets/native/entities/';
  indexPromise ??= fetch(`${base}manifest.json`).then((response) => {
    if (!response.ok) throw new Error(`Native entity index: ${response.status}`);
    return response.json() as Promise<EntityIndex>;
  }).catch(error=>{indexPromise=null;throw error;});
  const index = await indexPromise, entry = index.entities[id];
  if (!entry || entry.kind !== 'skinned' || !entry.rig || !entry.animations) throw new Error(`Unresolved native skinned template ${id}`);
  const response = await fetch(base + entry.manifest);
  if (!response.ok) throw new Error(`Native entity scene: ${response.status}`);
  const scene = await response.json() as EntityScene;
  if (scene.objects.length !== 1 || scene.objects[0].materials.length !== 1) throw new Error(`Native template ${id} needs multiple skin/material reconstruction`);
  const material = scene.materials[scene.objects[0].materials[0]];
  const texture = material.textures.find((binding) => ['_MainTex', '_AlbedoMap'].includes(binding.slot));
  if (!texture) throw new Error(`Native template diffuse binding unresolved for ${id}`);
  const folder = entry.manifest.slice(0, entry.manifest.lastIndexOf('/') + 1);
  const group = await loadNativeRig(base + entry.rig, base + folder + texture.file, texture);
  try {
    const animations = await loadNativeAnimationSet(base + entry.animations);
    group.userData.nativeTemplateId = id;
    return { group, animations };
  } catch (error) { disposeNativeObject(group); throw error; }
}
