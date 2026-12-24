import * as T from './lib/three.module.min.js'

export async function loadStormMaps(loader,effect){
  return Promise.all([effect.map,effect.mask].filter(Boolean).map(async layer=>{
    const texture=await loader.loadAsync('./assets/'+layer.substitute)
    texture.wrapS=texture.wrapT=T.RepeatWrapping
    texture.repeat.fromArray(layer.repeat)
    texture.offset.fromArray(layer.offset)
    return texture
  }))
}

export function stormMaterial(group,geometry,{stormEffect:effect,stormMaps}){
  const [noise,flame]=stormMaps.map(texture=>texture.clone())
  const colors=new Uint8Array(effect.alpha.length*4).fill(255)
  effect.alpha.forEach((value,i)=>colors[4*i+3]=value)
  geometry.setAttribute('color',new T.BufferAttribute(colors,4,true))
  if(!flame)group.stormGlow=true
  if(flame){
    // Use the flame's transparency and the noise's green channel together.
    // The two textures move independently in the dragon's local UV space.
    const [x,y,u,v]=effect.speed
    group.scrollSmoke=time=>{
      noise.offset.set(effect.map.offset[0]+x*time,effect.map.offset[1]+y*time)
      flame.offset.set(effect.mask.offset[0]+u*time,effect.mask.offset[1]+v*time)
    }
  }
  return new T.MeshBasicMaterial({
    map:flame||null,alphaMap:noise,vertexColors:true,transparent:true,
    blending:flame?T.NormalBlending:T.AdditiveBlending,
    side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    color:new T.Color().fromArray(effect.tint).multiplyScalar(effect.gain),
    opacity:effect.tint[3]*(flame?effect.gain:1)
  })
}
