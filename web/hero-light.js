import {outline} from './assets/hero-outline.js'

// Use the same direction as the battlefield's shadow camera. The mobile
// shader samples a six-sided light volume. The APK contains no Texture3D
// for it, so approximate the samples with one set of sky, side and ground
// colors. These linear RGB values also keep previews readable off the map.
export const sunOffset=[-24,60,14]
export const stageShadow={color:[8,19,44],opacity:.54}
// Half of the orthographic viewport spans one normalized camera unit.
export const previewOutlineLimit=.0045
export const direct=sunOffset.map(v=>v/Math.hypot(...sunOffset))
export const key=[1.03,.94,.81]
export const side=[.96,.99,1.08]
export const sky=[1.08,1.13,1.19]
export const ground=[.70,.69,.76]

export const vec=rgb=>'vec3('+rgb.map(n=>n.toFixed(8)).join(',')+')'

// 6da128789fa09866 uses local X after skinning, even on the second mesh
// of a multi-part hero. Compute the weight before raster interpolation.
export function lightSkin(shader){
  const profile=this.unitLight||outline
  shader.uniforms.skinOffset={value:profile.offset}
  shader.uniforms.skinCloud={value:profile.cloud}
  const varying='varying vec3 vSkinLight;\n'
  shader.vertexShader=varying+'uniform vec3 skinOffset;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`
    #include <skinning_vertex>
    vec3 skinN=mat3(modelMatrix)*objectNormal;
    skinN*=inversesqrt(max(0.000001,dot(skinN,skinN)));
    vec3 offset=skinOffset;
    float level=clamp(offset.y-transformed.x*offset.x,0.0,1.0);
    float weight=mix(offset.z,1.0,level*level);
    float facing=clamp(dot(skinN,${vec(direct)}),0.0,1.0);
    vec3 vertical=skinN.y>0.0?${vec(sky)}:${vec(ground)};
    vSkinLight=mix(${vec(side)},vertical,skinN.y*skinN.y)+${vec(key)}*(weight*facing);
  `)
  // Cloud shadow applies to the original albedo. Control textures are
  // blended after the cloud tint and receive the same incident light.
  shader.fragmentShader=varying+'uniform vec3 skinCloud;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    diffuseColor.rgb*=skinCloud;
  `).replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb*=vSkinLight;
  `)
}
