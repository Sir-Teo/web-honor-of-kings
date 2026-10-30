import * as THREE from 'three';

export const NATIVE_HERO_BODY_REFERENCE = {
  apkVersion: '12.1.1.6', shaderFileKey: '6da128789fa09866', shaderPathId: '8511883054250907143',
  shaderSha256: '9f5d9a6c41bd1b119336cee7354db8ddbefe9c4c9eed4a532fb29cd8a5774a4f',
  policyUrl: '/reference/native-roster/practice-body-shader-policy.json',
  policySha256: '627e13024ad1877bfab1e55b3f4d089f2747eba142311ac2e411e55fa0f984fd',
  passIndex: 1, blobIndex: 6,
  programUrl: '/assets/native/heroes/shader-programs/6da128789fa09866-9-blob6.glsl',
  programSha256: '368e4bbc1f309f68b23710d5df9ccd2deefa92ab9a5539fa893185885acd8d6a',
} as const;

type Vec3 = readonly [number, number, number];
type Vec4 = readonly [number, number, number, number];
export type NativeHeroBodySpace = 'unity-native' | 'reflected-x';
export interface NativeHeroBodyMatrices {
  objectToWorld: THREE.Matrix4;
  view: THREE.Matrix4;
  viewProjection: THREE.Matrix4;
}
export interface NativeHeroBodyInputs {
  /** This reference port supports only the explicitly selected plain body. */
  passIndex: 1;
  blobIndex: 6;
  programCode: string;
  localSpace: NativeHeroBodySpace;
  matrices: NativeHeroBodyMatrices;
  globals: {
    _MainLightDir: Vec3; _HeroEnvColor: Vec3; _HeroEvnIntensity: number;
    _HeroMainLightColor: Vec3; g_ExposureScale: Vec4; g_ColorMatrix: THREE.Matrix4;
  };
  material: {
    _MainTex_ST: Vec4; _HightOffset: Vec4; _FresnelPow: number; _FresnelIntension: number;
    _RimColor: Vec4; _HurtColor: Vec4; _TriggerLevelOffset: number;
    _ConstCloudShadowColor: Vec3; _MulColor: number; _PlayerId: number;
  };
  mainTexture: THREE.Texture;
  /** Exact retained one-mip sampler. Image/UV flip must be selected by caller. */
  sampler: {
    filterMode: 1; wrapU: 0; wrapV: 0; anisotropy: 1; mipBias: 0; mipCount: 1;
    flipY: boolean; colorDomain: 'native-encoded-rgb';
  };
}

const reflection = (space: NativeHeroBodySpace) => {
  if (space !== 'unity-native' && space !== 'reflected-x') throw new Error('Explicit native coordinate space required');
  return new THREE.Matrix4().makeScale(space === 'reflected-x' ? -1 : 1, 1, 1);
};

/** Explicit coordinate bridge only, not a claim that a Three camera is native.
 * Both current hero and full-roster exports declare reflected-X geometry/TRS.
 * No bridge/quality/camera values are inferred from an Object3D or its name. */
export function nativeHeroBodyMatricesFromThree(
  objectToWorld: THREE.Matrix4, view: THREE.Matrix4, projection: THREE.Matrix4,
  spaces: { local: NativeHeroBodySpace; world: NativeHeroBodySpace },
): NativeHeroBodyMatrices {
  const local = reflection(spaces.local), world = reflection(spaces.world);
  return {
    objectToWorld: world.clone().multiply(objectToWorld).multiply(local),
    view: view.clone().multiply(world),
    viewProjection: projection.clone().multiply(view).multiply(world),
  };
}

function finite(value: number, label: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Explicit finite native ${label} required`);
  return value;
}
function vector(value: readonly number[], width: 3 | 4, label: string) {
  if (!Array.isArray(value) || value.length !== width) throw new Error(`Explicit native ${label}[${width}] required`);
  value.forEach((v, i) => finite(v, `${label}[${i}]`));
  return width === 3 ? new THREE.Vector3(...value as unknown as Vec3) : new THREE.Vector4(...value as unknown as Vec4);
}
function matrix(value: THREE.Matrix4, label: string) {
  if (!value || !Array.isArray(value.elements) || value.elements.length !== 16) throw new Error(`Explicit native ${label} matrix required`);
  value.elements.forEach((v, i) => finite(v, `${label}[${i}]`));
  // Source declares four vec4 columns, so upload a float array, not a mat4
  // under a vec4-array uniform type. Column order is retained verbatim.
  return new Float32Array(value.elements);
}
function replaceOnce(source: string, find: string, replacement: string) {
  if (source.split(find).length !== 2) throw new Error(`Native program adaptation mismatch: ${find}`);
  return source.replace(find, replacement);
}

/** The exact recorded GLSL stays authoritative. Adapt only WebGL interface
 * bindings and prepend Three's native weighted skinning before source main. */
function shaders(code: string) {
  const boundary = '\n#ifdef FRAGMENT\n';
  if (code.split(boundary).length !== 2 || !code.startsWith('#ifdef VERTEX\n')) throw new Error('Native program stage boundaries differ');
  let [vertex, fragment] = code.split(boundary);
  vertex = vertex.slice('#ifdef VERTEX\n'.length);
  const stripEnd = (stage: string) => {
    if (!/\n#endif\s*$/.test(stage)) throw new Error('Native program stage end differs');
    return stage.replace(/\n#endif\s*$/, '');
  };
  vertex = stripEnd(vertex); fragment = stripEnd(fragment);
  for (const stage of ['vertex', 'fragment'] as const) {
    let value = stage === 'vertex' ? vertex : fragment;
    value = replaceOnce(value, '#version 300 es\n', '');
    // WebGL2 binds uniforms by name; explicit uniform locations in this
    // GLES source are unavailable there. This changes no shader arithmetic.
    value = replaceOnce(value, '#define UNITY_SUPPORTS_UNIFORM_LOCATION 1', '#define UNITY_SUPPORTS_UNIFORM_LOCATION 0');
    if (stage === 'vertex') vertex = value; else fragment = value;
  }
  vertex = replaceOnce(vertex, 'in highp vec4 in_POSITION0;', 'vec4 nativeSourcePosition;\n#define in_POSITION0 nativeSourcePosition');
  vertex = replaceOnce(vertex, 'in highp vec2 in_TEXCOORD0;', '#define in_TEXCOORD0 uv');
  vertex = replaceOnce(vertex, 'in highp vec3 in_NORMAL0;', 'vec3 nativeSourceNormal;\n#define in_NORMAL0 nativeSourceNormal');
  vertex = replaceOnce(vertex, 'void main()', 'void nativeRecoveredBodyMain()');
  vertex = `#include <common>\n#include <skinning_pars_vertex>\nuniform float nativeLocalReflectionX;\n${vertex}\nvoid main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  nativeSourcePosition = vec4(transformed, 1.0);
  nativeSourcePosition.x *= nativeLocalReflectionX;
  nativeSourceNormal = objectNormal;
  nativeSourceNormal.x *= nativeLocalReflectionX;
  nativeRecoveredBodyMain();
}\n`;
  return { vertex, fragment };
}

/** Conditional, explicit-input reference port of pass1/program6 only.
 * No active native keyword/pass/global state is implied. Texture clone belongs
 * to this material (nativeExtraTextures); caller retains the input texture. */
export async function createNativeHeroBodyMaterial(input: NativeHeroBodyInputs): Promise<THREE.ShaderMaterial> {
  if (input.passIndex !== 1 || input.blobIndex !== 6) throw new Error('Only explicit native plain body pass1/program6 is supported');
  reflection(input.localSpace);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input.programCode));
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  if (hash !== NATIVE_HERO_BODY_REFERENCE.programSha256) throw new Error('Native body program SHA256 mismatch');
  const sampler = input.sampler;
  if (sampler?.filterMode !== 1 || sampler.wrapU !== 0 || sampler.wrapV !== 0 || sampler.anisotropy !== 1 ||
      sampler.mipBias !== 0 || sampler.mipCount !== 1 || typeof sampler.flipY !== 'boolean' || sampler.colorDomain !== 'native-encoded-rgb')
    throw new Error('Explicit retained native body sampler/color policy required');
  if (!input.mainTexture?.isTexture) throw new Error('Explicit native main texture required');
  if (!input.globals || !input.material || !input.matrices) throw new Error('Explicit native globals, material values and matrices required');
  const uniforms: Record<string, THREE.IUniform> = {
    hlslcc_mtx4x4unity_ObjectToWorld: { value: matrix(input.matrices.objectToWorld, 'ObjectToWorld') },
    hlslcc_mtx4x4unity_MatrixV: { value: matrix(input.matrices.view, 'MatrixV') },
    hlslcc_mtx4x4unity_MatrixVP: { value: matrix(input.matrices.viewProjection, 'MatrixVP') },
    hlslcc_mtx4x4g_ColorMatrix: { value: matrix(input.globals.g_ColorMatrix, 'g_ColorMatrix') },
    nativeLocalReflectionX: { value: input.localSpace === 'reflected-x' ? -1 : 1 },
  };
  for (const name of ['_MainLightDir', '_HeroEnvColor', '_HeroMainLightColor'] as const)
    uniforms[name] = { value: vector(input.globals[name], 3, name) };
  uniforms._HeroEvnIntensity = { value: finite(input.globals._HeroEvnIntensity, '_HeroEvnIntensity') };
  uniforms.g_ExposureScale = { value: vector(input.globals.g_ExposureScale, 4, 'g_ExposureScale') };
  for (const name of ['_MainTex_ST', '_HightOffset', '_RimColor', '_HurtColor'] as const)
    uniforms[name] = { value: vector(input.material[name], 4, name) };
  uniforms._ConstCloudShadowColor = { value: vector(input.material._ConstCloudShadowColor, 3, '_ConstCloudShadowColor') };
  for (const name of ['_FresnelPow', '_FresnelIntension', '_TriggerLevelOffset', '_MulColor', '_PlayerId'] as const)
    uniforms[name] = { value: finite(input.material[name], name) };
  const source = shaders(input.programCode), texture = input.mainTexture.clone();
  texture.colorSpace = THREE.NoColorSpace; texture.flipY = sampler.flipY;
  texture.generateMipmaps = false; texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = sampler.anisotropy; texture.needsUpdate = true;
  uniforms._MainTex = { value: texture };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: source.vertex, fragmentShader: source.fragment, glslVersion: THREE.GLSL3,
    transparent: false, blending: THREE.NoBlending, side: THREE.FrontSide,
    depthWrite: true, depthTest: true, depthFunc: THREE.LessEqualDepth, toneMapped: false,
  });
  material.name = 'Native reference Hero_Battle_LOD2 pass1/program6';
  material.userData.nativeExtraTextures = [texture];
  material.userData.nativeHeroBodyReference = { ...NATIVE_HERO_BODY_REFERENCE, localSpace: input.localSpace, conditionalReferenceOnly: true };
  return material;
}
