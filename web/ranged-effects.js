import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {strafeOrigin} from './luban.js'
import {rangedHeight,rangedRise} from './ranged.js'
import {inSight} from './vision.js'

// Pair the prefab geometry with visually matching textures from the APK.
const parts={
  109:['heart','soul-blast'],184:['note','earworm'],
  118:['time','lane-blue'],112:['bullet','lane-red']
}
export async function rangedPools(scene,ids){
  if(!ids.length)return {}
  const loader=new T.TextureLoader(),pools={}
  const data=await fetch('assets/ranged.json').then(r=>r.json())
  await Promise.all(ids.map(async id=>{
    const [key,texture]=parts[id]
    const map=await loader.loadAsync('assets/'+texture+'.png')
    pools[id]=effectPool(scene,data[key],map,id===109?{transparent:false,depthWrite:true}:{blending:T.AdditiveBlending})
  }))
  return pools
}

export function previewProjectile(scene,id){
  if(parts[id])return rangedPools(scene,[id]).then(pools=>pools[id])
}

export async function rangedEffects(scene,game,camera){
  const ids=[...new Set(game.heroes.map(u=>u.hero.id).filter(id=>parts[id]))]
  if(!ids.length)return null
  const pools=await rangedPools(scene,ids)
  const axis=new T.Vector3(1,0,0),dir=new T.Vector3()
  return (visible,aspect,flight=game)=>{
    for(const shot of flight.shots){
      const id=shot.u.hero?.id
      if(!pools[id]||shot.launch||!visible(shot)||!inSight(game,shot,game.player.team))continue
      const mesh=pools[id].take(),dx=shot.v.x-shot.x,dz=shot.v.y-shot.y
      mesh.position.set(shot.x,rangedHeight(shot),shot.y)
      if(id===112){
        // Crossed streaks run along the local X axis.
        mesh.quaternion.setFromUnitVectors(axis,dir.set(dx,rangedRise(shot),dz).normalize())
        mesh.scale.setScalar(.13)
      }else{
        mesh.quaternion.copy(camera.quaternion)
        if(id===118){
          mesh.rotateZ(Math.atan2(-dz*aspect,dx))
          mesh.scale.set(46,3.6,1)
        }else{
          mesh.rotateZ(id===109?.28*Math.sin(flight.time*18):flight.time*9)
          mesh.rotateX(id===109?-Math.PI/2:Math.PI/2)
          mesh.scale.setScalar(id===109?3.5:1.6)
        }
      }
    }
    if(pools[112])for(const f of game.fx){
      if(!f.strafe)continue
      const a=(game.time-f.start)/f.duration
      const dx=f.end.x-f.p.x,dz=f.end.y-f.p.y,d=Math.hypot(dx,dz)
      const [,,forward,side,height]=strafeOrigin
      const along=a+(1-a)*forward/d,lateral=(1-a)*side/d
      const point={x:f.p.x+dx*along+dz*lateral,y:f.p.y+dz*along-dx*lateral}
      if(!visible(point)||!inSight(game,point,game.player.team))continue
      const mesh=pools[112].take(Math.min(1,(1-a)*4))
      mesh.position.set(point.x,height+a*.38,point.y)
      mesh.quaternion.setFromUnitVectors(axis,dir.set(dx,0,dz).normalize())
      mesh.scale.set(.24,.15,.15)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
