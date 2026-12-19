import {golemBuffDuration} from './jungle.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'

export async function golemBuffs(scene,game){
  const loader=new T.TextureLoader()
  const parts=await fetch('assets/golem-buffs.json').then(r=>r.json())
  const effects=await Promise.all(Object.entries(parts).map(async([key,part])=>{
    const [map,glow]=await Promise.all(['crystals','ground'].map(name=>loader.loadAsync('assets/'+key+'-'+name+'.png')))
    const ground=effectPool(scene,part.ground,glow,{blending:T.AdditiveBlending,opacity:.72})
    const size=new T.Vector3().fromArray(part.ground.scale).multiplyScalar(key==='azure'?2.1:2.25)
    const pool=effectPool(scene,part,map,{transparent:false,depthWrite:true})
    const rotation=new T.Quaternion().fromArray(part.rotation).normalize()
    const scale=new T.Vector3().fromArray(part.scale).multiplyScalar(key==='azure'?2:2.3)
    return {key,ground,size,part,pool,rotation,scale,rate:T.MathUtils.degToRad(part.degreesPerSecond)}
  }))
  return (hidden,visible,reduced)=>{
    const t=game.time
    for(const {key,ground,size,part,pool,rotation,scale,rate} of effects){
      for(const u of game.heroes){
        if(!(u[key]>t)||hidden.has(u)||!visible(u))continue
        const halo=ground.take()
        halo.position.set(u.x,.09,u.y)
        halo.scale.copy(size)
        halo.quaternion.fromArray(part.ground.rotation)
        const mesh=pool.take()
        mesh.position.set(u.x,.1,u.y)
        mesh.scale.copy(scale)
        mesh.rotation.set(0,reduced?0:rate*(golemBuffDuration+t-u[key]),0)
        mesh.quaternion.multiply(rotation)
      }
      ground.finish()
      pool.finish()
    }
  }
}
