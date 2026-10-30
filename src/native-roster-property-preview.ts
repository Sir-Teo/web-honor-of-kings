import { NATIVE_PREFAB_PREVIEW_PROFILE as policy } from './native-prefab-preview-profile';
import type { NativeRosterClip, NativeRosterModel } from './native-roster-model';
import type { NativeAnimationSource } from './native-animation';

export function nativePrefabPreviewBinding(modelId: string, modelSha256: string, clip: NativeRosterClip) {
  if (modelId !== policy.modelId || modelSha256 !== policy.modelSha256 || !clip.url) return undefined;
  const row = (policy.clips as Record<string, { sha256: string; path: string; constantValue: number }>)[clip.url];
  return row?.sha256 === clip.sha256 && clip.supportedTransformBinding && clip.unsupportedPropertyTrackCount === 1 ? row : undefined;
}

/** Validate the actual retained hierarchy and decoded property before omitting
 * it. Never redirect an absent property target to a similarly named node. */
export function validateNativePrefabPreview(data: NativeRosterModel, clip: NativeRosterClip, source: NativeAnimationSource['clips'][number], binding: NonNullable<ReturnType<typeof nativePrefabPreviewBinding>>) {
  const properties = source.property_tracks;
  if (properties?.length !== 1) throw new Error('Native prefab preview property count changed');
  const property = properties[0];
  if (property.path !== binding.path || property.target_class !== 1 || property.attribute !== 'm_IsActive' || property.width !== 1 ||
    property.values.length !== source.times.length || property.values.some(value => value !== binding.constantValue))
    throw new Error('Native prefab preview property changed');
  for (let index = 0; index < data.nodes.length; index++) {
    const names: string[] = []; let current = index;
    while (current >= 0 && current !== clip.animationOwner.rootNode) { names.unshift(data.nodes[current].name); current = data.nodes[current].parent; }
    if (current === clip.animationOwner.rootNode && names.join('/') === binding.path) throw new Error('Native prefab property target now exists');
  }
}
