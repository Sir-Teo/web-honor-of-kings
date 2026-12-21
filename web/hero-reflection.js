import * as T from './lib/three.module.min.js'
import {outline} from './assets/hero-outline.js'
import {direct,key,side,sky,ground} from './hero-light.js'

// The stream is ARGB32, bottom row first. Keep the APK channel order
// in both renderers and use views over one buffer for all eight levels.
export async function heroMatcap(){
  const response=await fetch('./assets/hero-matcap.bin')
  if(!response.ok)throw Error('Missing hero reflection data')
  const buffer=await response.arrayBuffer()
  const levels=[]
  let start=0
  for(let size=128;size>=1;size>>=1){
    const data=new Uint8Array(buffer,start,size*size*4)
    levels.push({data,width:size,height:size})
    start+=data.length
  }
  if(start!==buffer.byteLength)throw Error('Unexpected hero reflection size')
  const map=new T.DataTexture(levels[0].data,128,128)
  map.mipmaps=levels
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// The environment strength is scene data. Use the same ambient estimate
// as the other heroes while preserving the material's 50x squared samples.
export const environment=.55
const vec=rgb=>'vec3('+rgb.map(n=>n.toFixed(8)).join(',')+')'

export function shadeMapped(shader){
  const light=this.heroLight
  Object.assign(shader.uniforms,{
    heroLight:{value:light.map},heroMatcap:{value:light.cap},
    heroGlow:{value:light.glow},heroOffset:{value:light.offset},
    heroSurface:{value:new T.Vector2(light.gloss,light.metalness)}
  })
  const varyings='varying vec4 vReflection; varying vec2 vIncident;\n'
  shader.vertexShader=varyings+'uniform vec3 heroOffset;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec3 worldN=normalize(mat3(modelMatrix)*objectNormal);
    vec3 eyeN=mat3(viewMatrix)*worldN;
    vec3 ray=normalize(mvPosition.xyz);
    vec3 projected=cross(ray,eyeN);
    float grazing=1.0-clamp(dot(eyeN,-ray),0.0,1.0);
    float level=clamp(heroOffset.y-transformed.x*heroOffset.x,0.0,1.0);
    float weight=mix(heroOffset.z,1.0,level*level);
    vReflection=vec4(vec2(-projected.y,projected.x)*0.5+0.5,grazing*grazing,weight);
    vIncident=vec2(weight*max(dot(worldN,${vec(direct)}),0.0),worldN.y*abs(worldN.y));
  `)
  shader.fragmentShader=varyings+`
    uniform sampler2D heroLight,heroMatcap;
    uniform vec3 heroGlow;
    uniform vec2 heroSurface;
  `+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    #ifdef FIXED_REFLECTION
      vec3 mask=vec3(1.0);
    #else
      vec3 mask=texture2D(heroLight,vMapUv).rgb;
    #endif
    float rough=1.0+vReflection.w*(mask.r*heroSurface.x-1.0);
    float metal=mask.g*heroSurface.y;
    #ifdef FIXED_REFLECTION
      vec4 env=texture2D(heroMatcap,vReflection.xy).gbar;
    #else
      vec4 env=textureLod(heroMatcap,vReflection.xy,rough*6.0).gbar;
    #endif
    env*=env*50.0;
    vec3 albedo=diffuseColor.rgb;
    vec3 f0=albedo*metal+vec3((1.0-metal)*0.04+vReflection.z*max(0.0,0.532-rough));
    vec3 vertical=vIncident.y>0.0?${vec(sky)}:${vec(ground)};
    vec3 ambient=mix(${vec(side)},vertical,abs(vIncident.y));
    vec3 sun=${vec(key)}*vIncident.x;
    vec3 bounce=ambient*(env.rgb*${environment})+sun*(env.a*vReflection.w);
    vec3 diffuse=albedo*(1.0-max(0.0,metal-0.3))*(sun+ambient);
    diffuseColor.rgb=(diffuse+f0*bounce+albedo*heroGlow*mask.b)*${vec(outline.cloud)};
  `)
}
