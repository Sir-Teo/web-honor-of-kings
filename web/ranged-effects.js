import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {rangedPoint,rangedHeight,rangedRise} from './ranged.js'
import {inSight} from './vision.js'

// Pair the prefab geometry with visually matching textures from the APK.
const parts={
  109:['heart','soul-blast'],184:['note','earworm'],
  118:['time','lane-blue'],112:['bullet','lane-red']
}
async function rangedPools(scene,ids){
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
      if(shot.spark||!pools[id]||shot.launch||!visible(shot)||!inSight(game,shot,game.player.team))continue
      const point=rangedPoint(shot)
      const mesh=pools[id].take(),dx=shot.v.x-point.x,dz=shot.v.y-point.y
      mesh.position.set(point.x,rangedHeight(shot),point.y)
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
      const a=Math.min(1,Math.max(0,flight.time-f.start)/(f.strafe.flight??f.duration))
      const {x,y,height}=f.strafe
      const dx=f.end.x-x,dz=f.end.y-y
      const point={x:x+dx*a,y:y+dz*a}
      if(!visible(point)||!inSight(game,point,game.player.team))continue
      const mesh=pools[112].take(Math.min(1,(1-a)*4))
      mesh.position.set(point.x,height+a*.38,point.y)
      mesh.quaternion.setFromUnitVectors(axis,dir.set(dx,0,dz).normalize())
      mesh.scale.set(.24,.15,.15)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
