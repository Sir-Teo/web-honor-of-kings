import * as THREE from 'three';
import { NATIVE_SHADOW_PROFILE } from './native-shadow-profile';

export function nativeShadowBinding(rendererId: string, rendererSha256: string, materialSha256: string) {
  const binding = (NATIVE_SHADOW_PROFILE.renderers as Record<string, {
    rendererSha256: string; materialSha256: string; groundLevel: number; textureUrl: string;
    scale: { x: number; y: number }; offset: { x: number; y: number };
  }>)[rendererId];
  return binding?.rendererSha256 === rendererSha256 && binding.materialSha256 === materialSha256 ? binding : undefined;
}

/** Captured single-pass Alpha_Multiply. Native Gamma-domain RGB is emitted
 * directly. Ordinary missing COLOR0 is source-proved white for these meshes. */
export function createNativeShadowMaterial(texture: THREE.Texture, binding: NonNullable<ReturnType<typeof nativeShadowBinding>>) {
  texture.colorSpace = THREE.NoColorSpace; texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 1;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      nativeMainTex: { value: texture }, nativeGroundLevel: { value: binding.groundLevel },
      nativeMainTexST: { value: new THREE.Vector4(binding.scale.x, binding.scale.y, binding.offset.x, binding.offset.y) },
      nativeVertexColor: { value: new THREE.Vector4(...NATIVE_SHADOW_PROFILE.defaultVertexColor) },
    },
    vertexShader: `uniform mediump float nativeGroundLevel;
uniform vec4 nativeMainTexST;
uniform mediump vec4 nativeVertexColor;
varying highp vec2 nativeShadowUv;
varying mediump vec4 nativeShadowColor;
void main() {
  vec4 world = position.y * modelMatrix[1];
  world = modelMatrix[0] * position.x + world;
  world = modelMatrix[2] * position.z + world;
  world = world + modelMatrix[3];
  float h = min(abs(world.y - nativeGroundLevel) * 0.25, 1.0);
  nativeShadowColor = vec4((1.0 + h) * nativeVertexColor.rgb, 0.600000024 * h);
  nativeShadowUv = uv * nativeMainTexST.xy + nativeMainTexST.zw;
  world.y = nativeGroundLevel;
  gl_Position = projectionMatrix * viewMatrix * world;
}`,
    fragmentShader: `uniform mediump sampler2D nativeMainTex;
varying highp vec2 nativeShadowUv;
varying mediump vec4 nativeShadowColor;
void main() {
  mediump vec3 factor = max(nativeShadowColor.www, nativeShadowColor.rgb);
  mediump vec4 sampleColor = texture2D(nativeMainTex, nativeShadowUv);
  mediump vec4 outputColor;
  outputColor.rgb = clamp(factor * sampleColor.rgb, 0.0, 1.0);
  outputColor.a = sampleColor.a;
  gl_FragColor = outputColor;
}`,
    transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    // Source ColorWriteMask14 writes RGB only. Zero/One for alpha preserves
    // destination alpha equivalently without changing renderer-global masks.
    blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, side: THREE.FrontSide,
    toneMapped: false,
  });
  material.userData.nativeExtraTextures = [texture];
  material.userData.nativeShadowPolicy = NATIVE_SHADOW_PROFILE.proofUrl;
  return material;
}
