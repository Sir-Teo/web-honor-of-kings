import {LinearFilter,RepeatWrapping,TextureLoader} from './lib/three.module.min.js'
import {controlStyle} from './assets/control-style.js'

export async function controlTexture(key){
  const map=await new TextureLoader().loadAsync('./assets/control-'+key+'.png')
  // The shader squares the sampled RGB itself. Skip automatic sRGB decode.
  map.wrapS=map.wrapT=RepeatWrapping
  map.generateMipmaps=false
  map.minFilter=map.magFilter=LinearFilter
  return map
}

// Use the original rig, UVs and diffuse map. Only the controlled model gets
// these uniforms, even when the underlying textures are shared between actors.
function install(body,texture,canvas){
  const surface={value:texture},amount={value:0}
  if(canvas)return {surface,amount}
  body.traverse(part=>{
    if(!part.isSkinnedMesh||!part.material.map||part.defeatLayer||part.stormEffect)return
    const material=part.material,lighting=material.onBeforeCompile
    const program=material.customProgramCacheKey()+'-control'
    material.customProgramCacheKey=()=>program
    material.onBeforeCompile=(shader,renderer)=>{
      lighting.call(material,shader,renderer)
      shader.uniforms.controlMap=surface
      shader.uniforms.controlAmount=amount
      shader.vertexShader='varying vec2 vControlUv;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vControlUv=uv*${controlStyle.tiles.toFixed(1)};
      `)
      // Reflective shaders mix the lit mineral after the base reflection
      // and glow. Simple skins receive their incident light after this mix.
      const anchor=part.mobileSkin||material.heroLight?'#include <color_fragment>':'#include <map_fragment>'
      shader.fragmentShader=`
        varying vec2 vControlUv;
        uniform sampler2D controlMap;
        uniform float controlAmount;
      `+shader.fragmentShader.replace(anchor,`
        ${anchor}
        if(controlAmount>0.0){
          vec3 mineral=texture2D(controlMap,vControlUv).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,mineral*mineral${material.heroLight?'*(sun+ambient)':''},controlAmount);
        }
      `)
    }
    material.needsUpdate=true
  })
  return {surface,amount}
}

export function releaseSurface(body){
  if(body.control)body.control.amount.value=0
}

export function holdSurface(body,u,t,maps){
  const stone=u.petrifiedUntil>t
  const map=u.hp&&!(u.moonUntil>t)&&(stone?maps.stone:u.frozen>t&&maps.ice)
  if(!map){releaseSurface(body);return false}
  const control=body.control??=install(body,map,maps.canvas)
  control.surface.value=map
  // Hero_Hurt_Shihua stores an effect factor of 0.85.
  control.amount.value=stone?controlStyle.stone:1
  // On first sight, sample a valid pose before holding it. Never retain
  // a recycled minion's death or a monster's previous life.
  return !!body.last&&body.last!=='Dead'&&body.last!=='Dead_Suit'
}
