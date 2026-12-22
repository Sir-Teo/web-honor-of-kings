import * as T from './lib/three.module.min.js'
import {suit} from './assets/193-suit.js'

// Hero_Dissolve_Mask scrolls across the suit's original UVs in Unity time.
// The shadow caster uses the same discard, without the lit edge.
function dissolve(shader,uniforms,depth){
  Object.assign(shader.uniforms,uniforms)
  shader.fragmentShader=`
    uniform sampler2D armorMask;
    uniform float armorProgress, armorWidth;
    uniform vec2 armorOffset;
    uniform vec3 armorEdge;
  `+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    if (armorProgress < 1.0) {
      vec3 mask = texture2D(armorMask, vMapUv + armorOffset).rgb;
      float value = mask.g * 0.9 + 0.05 + armorProgress * 1.33;
      if (value < 1.0) discard;
      ${depth?'':`
        float edge = 1.0 - step(1.0 + armorWidth, value);
        edge = clamp(edge + (1.0 - mask.b) * (1.0 - armorProgress), 0.0, 1.0);
        diffuseColor.rgb += edge * armorEdge;
      `}
    }
  `)
}

export function armorMask(mesh,map){
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=false
  map.minFilter=map.magFilter=T.LinearFilter
  mesh.dissolve={
    armorMask:{value:map},armorProgress:{value:1},armorOffset:{value:new T.Vector2()},
    armorEdge:{value:new T.Color().fromArray(suit.edge).convertSRGBToLinear()},
    armorWidth:{value:suit.width}
  }
  mesh.material.addEventListener('dispose',()=>map.dispose())
}

export function armorMaterial(mesh,lighting){
  const uniforms=mesh.dissolve
  mesh.material.onBeforeCompile=shader=>{
    lighting(shader)
    dissolve(shader,uniforms,false)
  }
  const depth=mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mesh.material.map})
  depth.onBeforeCompile=shader=>dissolve(shader,uniforms,true)
  mesh.material.addEventListener('dispose',()=>depth.dispose())
}

// No material animation curve was present in Spell3. Use the duration of
// the transform pulse at either end of the eight second gameplay window.
export function armorPhase(mesh,age){
  if(!mesh.dissolve)return
  const {armorProgress,armorOffset}=mesh.dissolve
  armorProgress.value=age>=0&&age<=8?Math.min(1,age/.4,(8-age)/.4):1
  if(armorProgress.value<1)armorOffset.value.fromArray(suit.scroll).multiplyScalar(age/20)
}
