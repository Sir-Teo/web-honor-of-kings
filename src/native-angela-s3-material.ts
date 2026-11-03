import {assetSha256} from './asset-sha256';
import * as THREE from 'three';
import {NATIVE_ANGELA_S3_MATERIAL_PROFILES as PROFILES} from './native-angela-s3-material-profile';

type Vec4 = readonly [number, number, number, number];
export type NativeProjectileSpace = 'unity-native' | 'reflected-x';
export interface NativeProjectileMatrices { objectToWorld: THREE.Matrix4; viewProjection: THREE.Matrix4 }
export interface NativeProjectileGlobals { _Time: Vec4; _UVTime: Vec4 }
export interface NativeAngelaS3MaterialInputs {
  layer:'glow'|'beam';
  passIndex:0; blobIndex:8|10;
  rgbWriteMaskContract:'opaque-default-no-alpha-bits';
  /** Explicit compiled keyword choice, not a runtime keyword observation. */
  keywords: readonly string[];
  programCode: string;
  localSpace: NativeProjectileSpace;
  matrices: NativeProjectileMatrices;
  globals: NativeProjectileGlobals;
  mainTexture: THREE.Texture;
  sampler: { filterMode: 1; wrapU: 0; wrapV: 0; anisotropy: 1; mipBias: 0; mipCount: 1; flipY: boolean; colorDomain: 'native-encoded-rgb' };
}
/** Exact source Additive profile supplied by a generated material projection. */
export interface NativeSourceAdditiveProfile {
  variant:{blobIndex:number;keywords:readonly string[];programSha256:string;programUrl:string};
  materialSource:{name:string};
  savedUniforms:Readonly<Record<string,number|readonly number[]>>;
  renderState:{zTest:number};
  texture:{url:string;sha256:string};
  proof:{url:string;sha256:string};
}
const finite = (v: number, label: string) => { if (!Number.isFinite(v)) throw new Error(`Finite native particle ${label} required`); return v; };
function vector(value: readonly number[], label: string) {
  if (!Array.isArray(value) || value.length !== 4) throw new Error(`Explicit native particle ${label} vec4 required`);
  value.forEach(v => finite(v, label)); return new THREE.Vector4(...value as unknown as Vec4);
}
function columns(value: THREE.Matrix4, label: string) {
  if (!value || !Array.isArray(value.elements) || value.elements.length !== 16) throw new Error(`Explicit native particle ${label} matrix required`);
  value.elements.forEach(v => finite(v, label)); return new Float32Array(value.elements);
}
function reflection(space: NativeProjectileSpace) {
  if (space !== 'unity-native' && space !== 'reflected-x') throw new Error('Explicit native particle coordinate space required');
  return new THREE.Matrix4().makeScale(space === 'reflected-x' ? -1 : 1, 1, 1);
}
/** Bridge caller-prepared particle streams once. Billboard orientation, stretch,
 * cutout topology and particle simulation remain upstream responsibilities. */
export function nativeProjectileMatricesFromThree(objectToWorld: THREE.Matrix4, viewProjection: THREE.Matrix4,
  spaces: { local: NativeProjectileSpace; world: NativeProjectileSpace }): NativeProjectileMatrices {
  const world = reflection(spaces.world), local = reflection(spaces.local);
  return { objectToWorld: world.clone().multiply(objectToWorld).multiply(local), viewProjection: viewProjection.clone().multiply(world) };
}
/** Exact source vertex inputs. Color is RGBA, not Three's optional RGB color
 * chunk; UV zw is retained even though selected program consumes only xy. */
export function assertNativeProjectileVisualGeometry(geometry: THREE.BufferGeometry) {
  const position = geometry.getAttribute('position');
  if (!position || position.itemSize !== 3 || position.count < 3) throw new Error('Prepared native particle position xyz required');
  for (const [name, width] of [['position', 3], ['nativeParticleUV', 4], ['nativeParticleColor', 4]] as const) {
    const attribute = geometry.getAttribute(name);
    if (!attribute || attribute.itemSize !== width || attribute.count !== position.count) throw new Error(`Prepared native particle ${name}/${width} required`);
    for (let i = 0; i < attribute.count; i++) for (let k = 0; k < width; k++) finite(attribute.getComponent(i, k), name);
  }
  const index = geometry.getIndex();
  if (index) for (let i = 0; i < index.count; i++) if (!Number.isInteger(index.getX(i)) || index.getX(i) < 0 || index.getX(i) >= position.count) throw new Error('Native particle index outside prepared stream');
}
function once(source: string, token: string, value: string) {
  if (source.split(token).length !== 2) throw new Error(`Native particle shader interface mismatch: ${token}`);
  return source.replace(token, value);
}
function adapt(code: string) {
  const boundary = '\n#ifdef FRAGMENT\n';
  if (!code.startsWith('#ifdef VERTEX\n') || code.split(boundary).length !== 2) throw new Error('Native particle shader stages differ');
  let [vertex, fragment] = code.slice('#ifdef VERTEX\n'.length).split(boundary);
  const stage = (text: string) => {
    if (!/\n#endif\s*$/.test(text)) throw new Error('Native particle shader stage end differs');
    return once(once(text.replace(/\n#endif\s*$/, ''), '#version 300 es\n', ''), '#define UNITY_SUPPORTS_UNIFORM_LOCATION 1', '#define UNITY_SUPPORTS_UNIFORM_LOCATION 0');
  };
  vertex = stage(vertex); fragment = stage(fragment);
  vertex = once(vertex, 'in highp vec4 in_POSITION0;', 'vec4 nativeParticlePosition;\n#define in_POSITION0 nativeParticlePosition');
  vertex = once(vertex, 'in highp vec4 in_TEXCOORD0;', 'in highp vec4 nativeParticleUV;\n#define in_TEXCOORD0 nativeParticleUV');
  vertex = once(vertex, 'in mediump vec4 in_COLOR0;', 'in mediump vec4 nativeParticleColor;\n#define in_COLOR0 nativeParticleColor');
  vertex = once(vertex, 'void main()', 'void nativeRecoveredParticleMain()');
  vertex = `uniform float nativeLocalReflectionX;\n${vertex}\nvoid main() {\n  nativeParticlePosition = vec4(position, 1.0);\n  nativeParticlePosition.x *= nativeLocalReflectionX;\n  nativeRecoveredParticleMain();\n}\n`;
  return {vertex, fragment};
}
/** Per-draw shared-material input update. No clock-unit/default UV motion or
 * Shader.SetGlobal state is invented here. Caller supplies both vectors. */
export function updateNativeAngelaS3Material(material: THREE.ShaderMaterial, matrices: NativeProjectileMatrices, globals: NativeProjectileGlobals) {
  if (!material.userData.nativeProjectileVisual) throw new Error('Native particle reference material required');
  const model = columns(matrices.objectToWorld, 'ObjectToWorld'), vp = columns(matrices.viewProjection, 'MatrixVP');
  const time = vector(globals._Time, '_Time'), uvTime = vector(globals._UVTime, '_UVTime');
  (material.uniforms.hlslcc_mtx4x4unity_ObjectToWorld.value as Float32Array).set(model);
  (material.uniforms.hlslcc_mtx4x4unity_MatrixVP.value as Float32Array).set(vp);
  (material.uniforms._Time.value as THREE.Vector4).copy(time); (material.uniforms._UVTime.value as THREE.Vector4).copy(uvTime);
  material.uniformsNeedUpdate = true;
}
/** Conditional original LOD4 S3 Additive beam/glow material. Preserve source RGB
 * and alpha arithmetic. Source lifecycle, billboard streams and active variant
 * selection are separate from this material factory. Owns only its texture clone. */
export async function createNativeAngelaS3Material(input: NativeAngelaS3MaterialInputs) {
  if(input.layer!=='glow'&&input.layer!=='beam')throw new Error('Exact S3 beam/glow material layer required');
  return createNativeSourceAdditiveMaterial(input,PROFILES[input.layer]);
}
/** Shared original Additive shader ABI, with each effect's own authenticated
 * material values and texture. Geometry and active global variants stay upstream. */
export async function createNativeSourceAdditiveMaterial(input:NativeAngelaS3MaterialInputs,PROFILE:NativeSourceAdditiveProfile){
  if(input.rgbWriteMaskContract!=='opaque-default-no-alpha-bits')throw new Error('Explicit RGB-only opaque default framebuffer contract required');
  if(PROFILE.renderState.zTest!==4&&PROFILE.renderState.zTest!==8)throw new Error('Supported source Additive depth comparison required');
  if (input.passIndex !== 0 || input.blobIndex !== PROFILE.variant.blobIndex || input.keywords.length !== PROFILE.variant.keywords.length ||
      [...input.keywords].sort().join('|') !== [...PROFILE.variant.keywords].sort().join('|')) throw new Error('Explicit native Additive selected material variant required');
  reflection(input.localSpace);
  const hash = await assetSha256(input.programCode);
  if (hash !== PROFILE.variant.programSha256) throw new Error('Native particle program SHA256 mismatch');
  const s = input.sampler;
  if (!s || s.filterMode !== 1 || s.wrapU !== 0 || s.wrapV !== 0 || s.anisotropy !== 1 || s.mipBias !== 0 || s.mipCount !== 1 || typeof s.flipY !== 'boolean' || s.colorDomain !== 'native-encoded-rgb') throw new Error('Explicit source native particle sampler/color domain required');
  if (!input.mainTexture?.isTexture) throw new Error('Explicit native particle texture required');
  const uniforms: Record<string, THREE.IUniform> = {
    hlslcc_mtx4x4unity_ObjectToWorld: {value: columns(input.matrices.objectToWorld, 'ObjectToWorld')},
    hlslcc_mtx4x4unity_MatrixVP: {value: columns(input.matrices.viewProjection, 'MatrixVP')},
    _Time: {value: vector(input.globals._Time, '_Time')}, _UVTime: {value: vector(input.globals._UVTime, '_UVTime')},
    nativeLocalReflectionX: {value: input.localSpace === 'reflected-x' ? -1 : 1},
  };
  for(const[name,value]of Object.entries(PROFILE.savedUniforms))uniforms[name]={value:Array.isArray(value)?vector(value,name):finite(value as number,name)};
  const shader = adapt(input.programCode), texture = input.mainTexture.clone();
  texture.colorSpace = THREE.NoColorSpace; texture.flipY = s.flipY; texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = THREE.LinearFilter; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 1; texture.needsUpdate = true; uniforms._MainTex = {value: texture};
  const material = new THREE.ShaderMaterial({uniforms, vertexShader: shader.vertex, fragmentShader: shader.fragment, glslVersion: THREE.GLSL3,
    transparent: true, blending: THREE.CustomBlending, premultipliedAlpha: false,
    blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
    blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.SrcAlphaFactor, blendDstAlpha: THREE.OneFactor,
    side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false, depthTest: true, depthFunc: PROFILE.renderState.zTest===8?THREE.AlwaysDepth:THREE.LessEqualDepth,
    colorWrite: true, alphaToCoverage: false, polygonOffset: false,
    stencilWrite: true, stencilWriteMask: 255, stencilFuncMask: 255, stencilRef: 0,
    stencilFunc: THREE.AlwaysStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp,
    toneMapped: false});
  material.name=`Native source ${PROFILE.materialSource.name} Additive blob${input.blobIndex}`;
  material.onBeforeRender=(renderer)=>assertNativeS3OpaquePresentation(renderer);
  material.userData.nativeExtraTextures = [texture];
  material.userData.nativeProjectileVisual = {proof: PROFILE.proof, sourceRenderQueue: 3000, passIndex: 0, blobIndex: input.blobIndex, sourceColorMask:14, rgbWriteMaskContract:input.rgbWriteMaskContract, layer:input.layer, conditionalOnly: true, localSpace: input.localSpace};
  return material;
}

/** Source RGB-only write mask is equivalent on stored channels only when this
 * exact active target has no alpha storage. RGBA/offscreen draws reject. */
export function assertNativeS3OpaquePresentation(renderer:THREE.WebGLRenderer){
  const gl=renderer.getContext();
  if(renderer.getRenderTarget()!==null||gl.getContextAttributes()?.alpha!==false||gl.getParameter(gl.ALPHA_BITS)!==0)throw new Error('Source Additive RGB mask requires opaque default framebuffer with ALPHA_BITS=0');
}
/** Authenticate both selected program and its own source PNG; input texture remains caller-owned. */
export async function loadNativeAngelaS3MaterialAssets(layer:'glow'|'beam'){
  const profile=PROFILES[layer];if(!profile)throw new Error('Exact S3 material layer required');
  return loadNativeSourceAdditiveAssets(profile);
}
export async function loadNativeSourceAdditiveAssets(profile:NativeSourceAdditiveProfile,sharedProgramCode?:string){
  async function checked(url:string,sha:string){
    const response=await fetch(url);if(!response.ok)throw new Error(`Native Additive source HTTP${response.status}`);
    const bytes=await response.arrayBuffer(),hash=await assetSha256(bytes);
    if(hash!==sha)throw new Error('Native Additive source hash mismatch');return bytes;
  }
  const shared=sharedProgramCode===undefined?undefined:new TextEncoder().encode(sharedProgramCode);
  if(shared&&await assetSha256(shared.buffer)!==profile.variant.programSha256)throw new Error('Shared native Additive source hash mismatch');
  const[program,png]=await Promise.all([shared??checked(profile.variant.programUrl,profile.variant.programSha256),checked(profile.texture.url,profile.texture.sha256)]);
  const image=new Image(),url=URL.createObjectURL(new Blob([png],{type:'image/png'}));image.src=url;
  try{await image.decode();}finally{URL.revokeObjectURL(url);}
  const texture=new THREE.Texture(image);texture.needsUpdate=true;
  return{programCode:new TextDecoder().decode(program),texture};
}
