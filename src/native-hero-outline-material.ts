import * as THREE from 'three';
import type { NativeHeroBodyMatrices, NativeHeroBodySpace } from './native-hero-body-material';
export { nativeHeroBodyMatricesFromThree } from './native-hero-body-material';

export const NATIVE_HERO_OUTLINE_REFERENCE = {
  apkVersion: '12.1.1.6', shaderFileKey: '6da128789fa09866', shaderPathId: '8511883054250907143',
  shaderSha256: '9f5d9a6c41bd1b119336cee7354db8ddbefe9c4c9eed4a532fb29cd8a5774a4f',
  policyUrl: '/reference/native-roster/practice-body-shader-policy.json',
  policySha256: '627e13024ad1877bfab1e55b3f4d089f2747eba142311ac2e411e55fa0f984fd',
  passIndex: 0, blobIndex: 1, passName: 'GEOOUTLINE',
  programUrl: '/assets/native/heroes/shader-programs/6da128789fa09866-9-blob1.glsl',
  programSha256: '04e1ca7116ee36b7272c5835e758aa2853cdd55e324a81c68478c4295a4b326e',
} as const;

export interface NativeHeroOutlineInputs {
  passIndex: 0;
  blobIndex: 1;
  programCode: string;
  localSpace: NativeHeroBodySpace;
  matrices: Pick<NativeHeroBodyMatrices, 'objectToWorld' | 'viewProjection'>;
  globals: { g_ColorMatrix: THREE.Matrix4 };
  material: { _OutlineColor: readonly [number, number, number, number]; _OutlineSize: number };
}

function scalar(value: number, label: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Explicit finite native outline ${label} required`);
  return value;
}
function columns(value: THREE.Matrix4, label: string) {
  if (!value || !Array.isArray(value.elements) || value.elements.length !== 16)
    throw new Error(`Explicit native outline ${label} matrix required`);
  value.elements.forEach((v, i) => scalar(v, `${label}[${i}]`));
  return new Float32Array(value.elements);
}
function replaceOnce(source: string, find: string, value: string) {
  if (source.split(find).length !== 2) throw new Error(`Native outline interface mismatch: ${find}`);
  return source.replace(find, value);
}
function adaptProgram(code: string) {
  const boundary = '\n#ifdef FRAGMENT\n';
  if (!code.startsWith('#ifdef VERTEX\n') || code.split(boundary).length !== 2)
    throw new Error('Native outline stage boundaries differ');
  let [vertex, fragment] = code.split(boundary);
  vertex = vertex.slice('#ifdef VERTEX\n'.length);
  const stripEnd = (stage: string) => {
    if (!/\n#endif\s*$/.test(stage)) throw new Error('Native outline stage end differs');
    return stage.replace(/\n#endif\s*$/, '');
  };
  vertex = replaceOnce(stripEnd(vertex), '#version 300 es\n', '');
  fragment = replaceOnce(stripEnd(fragment), '#version 300 es\n', '');
  vertex = replaceOnce(vertex, '#define UNITY_SUPPORTS_UNIFORM_LOCATION 1', '#define UNITY_SUPPORTS_UNIFORM_LOCATION 0');
  vertex = replaceOnce(vertex, 'in highp vec4 in_POSITION0;', 'vec4 nativeOutlinePosition;\n#define in_POSITION0 nativeOutlinePosition');
  vertex = replaceOnce(vertex, 'in highp vec3 in_NORMAL0;', 'vec3 nativeOutlineNormal;\n#define in_NORMAL0 nativeOutlineNormal');
  vertex = replaceOnce(vertex, 'void main()', 'void nativeRecoveredOutlineMain()');
  vertex = `#include <common>\n#include <skinning_pars_vertex>\nuniform float nativeLocalReflectionX;\n${vertex}\nvoid main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  nativeOutlinePosition = vec4(transformed, 1.0);
  nativeOutlinePosition.x *= nativeLocalReflectionX;
  nativeOutlineNormal = objectNormal;
  nativeOutlineNormal.x *= nativeLocalReflectionX;
  nativeRecoveredOutlineMain();
}\n`;
  return { vertex, fragment };
}

/** Conditional reference of native pass0/program1. The caller schedules this
 * separate skinned/static draw; no native activation or pass order is inferred.
 * Matrices/globals are explicit snapshots, with no camera/lighting defaults. */
export async function createNativeHeroOutlineMaterial(input: NativeHeroOutlineInputs): Promise<THREE.ShaderMaterial> {
  if (input.passIndex !== 0 || input.blobIndex !== 1) throw new Error('Only explicit native outline pass0/program1 is supported');
  if (input.localSpace !== 'reflected-x' && input.localSpace !== 'unity-native')
    throw new Error('Explicit native outline coordinate space required');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input.programCode));
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  if (hash !== NATIVE_HERO_OUTLINE_REFERENCE.programSha256) throw new Error('Native outline program SHA256 mismatch');
  if (!input.matrices || !input.globals || !input.material) throw new Error('Explicit native outline matrices, globals and material values required');
  const color = input.material._OutlineColor;
  if (!Array.isArray(color) || color.length !== 4) throw new Error('Explicit native outline RGBA required');
  color.forEach((v, i) => scalar(v, `_OutlineColor[${i}]`));
  const uniforms = {
    hlslcc_mtx4x4unity_ObjectToWorld: { value: columns(input.matrices.objectToWorld, 'ObjectToWorld') },
    hlslcc_mtx4x4unity_MatrixVP: { value: columns(input.matrices.viewProjection, 'MatrixVP') },
    hlslcc_mtx4x4g_ColorMatrix: { value: columns(input.globals.g_ColorMatrix, 'g_ColorMatrix') },
    _OutlineColor: { value: new THREE.Vector4(...color) },
    _OutlineSize: { value: scalar(input.material._OutlineSize, '_OutlineSize') },
    nativeLocalReflectionX: { value: input.localSpace === 'reflected-x' ? -1 : 1 },
  };
  const source = adaptProgram(input.programCode);
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: source.vertex, fragmentShader: source.fragment, glslVersion: THREE.GLSL3,
    // Source queue is Geometry/Opaque. Blend state alone does not authorize
    // moving this pass into Three's transparent sorting queue.
    transparent: false, blending: THREE.CustomBlending, premultipliedAlpha: false,
    blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.SrcAlphaFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    side: THREE.BackSide, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth,
    colorWrite: true, alphaToCoverage: false,
    polygonOffset: false, polygonOffsetFactor: 0, polygonOffsetUnits: 0,
    stencilWrite: true, stencilWriteMask: 255, stencilFuncMask: 255, stencilRef: 0,
    stencilFunc: THREE.AlwaysStencilFunc, stencilFail: THREE.KeepStencilOp,
    stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp,
    toneMapped: false,
  });
  material.name = 'Native reference Hero_Battle_LOD2 GEOOUTLINE pass0/program1';
  material.userData.nativeHeroOutlineReference = { ...NATIVE_HERO_OUTLINE_REFERENCE, localSpace: input.localSpace, conditionalReferenceOnly: true };
  return material;
}
