import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {enchantDuration} from './lu-bu.js'

// The released rig's grip is at a different origin from the FX prefab.
// Align the two flares and the point with the Prop1 vertices at Z 1.07,
// 1.81 and 2.79. The broad flow plane sits around the same blade.
function mount(layer,flow){
  const offset=new T.Vector3().fromArray(layer.positionOffset)
  offset.z+=flow?-2.87:.49
  return new T.Matrix4().compose(offset,new T.Quaternion().fromArray(layer.rotation),
    new T.Vector3().fromArray(layer.size))
}

// The linked glow texture streams are detached. Reuse Lu Bu's attack
// highlight and shield flow, keeping their UV transforms independent.
export function enchantPool(scene,layers,core,wind,low){
  const parts=[]
  for(const [name,layer] of Object.entries(layers)){
    const flow=name==='qiliu01'
    if(flow&&low)continue
    const map=(flow?wind:core)?.clone()
    if(!map)continue
    const desc=layer.maps[0]
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.fromArray(desc.repeat)
    map.offset.fromArray(desc.offset)
    const pool=effectPool(scene,layer,map,{blending:name==='baodian'?T.AdditiveBlending:T.NormalBlending})
    const [width,height,depth]=layer.size
    const particle={...layer,width:[[0,width]],length:[[0,height]],depth}
    parts.push({name,pool,map,particle,matrix:mount(layer,flow)})
  }
  const local=new T.Matrix4()
  function draw(weapon,age,reduced){
    if(!weapon||!Number.isFinite(age)||age<0||age>=enchantDuration)return
    weapon.updateWorldMatrix(true,false)
    local.copy(scene.matrixWorld).invert().multiply(weapon.matrixWorld)
    for(const {name,pool,map,particle,matrix} of parts){
      const frame=particleFrame(particle,reduced?1:age)
      if(!frame)continue
      const mesh=pool.take(frame.alpha*particle.tint[3])
      mesh.matrixAutoUpdate=false
      mesh.matrix.multiplyMatrices(local,matrix)
      mesh.matrixWorldNeedsUpdate=true
      const [r,g,b]=frame.rgb,[red,green,blue]=particle.tint
      mesh.material.color.setRGB(red*r,green*g,blue*b).multiplyScalar(particle.gain/255)
      if(name==='qiliu01')map.offset.y=particle.maps[0].offset[1]+age*particle.scroll
    }
  }
  return {draw,finish(){for(const part of parts)part.pool.finish()}}
}
