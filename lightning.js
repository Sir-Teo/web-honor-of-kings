import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {rangedPoint} from './ranged.js'
import {inSight} from './vision.js'

// Each ribbon runs along local Z. Its UVs cross the ribbon on V, while
// the APK streak is brightest down the middle of U.
export async function lightningPools(scene,preview=false){
  const [parts,map]=await Promise.all([
    fetch('assets/lightning.json').then(r=>r.json()),
    new T.TextureLoader().loadAsync('assets/healing-streak.png')
  ])
  map.center.set(.5,.5)
  map.rotation=Math.PI/2
  return parts.map(part=>effectPool(scene,part,map,{
    blending:T.AdditiveBlending,alphaMap:preview?map:null
  }))
}

export function arc(pools,start,end,age,color,seed,reduced=false){
  if(age<0||age>=1)return
  const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z
  const ground=Math.hypot(dx,dz),distance=Math.hypot(ground,dy)
  if(distance<.05)return
  const frame=(seed+(reduced?0:Math.floor(age*4)))%pools.length
  const width=Math.min(1.9,.43*distance)
  const bolt=pools[frame].take((1-age)*.95)
  bolt.material.color.set(color)
  bolt.position.copy(start)
  bolt.rotation.set(-Math.atan2(dy,ground),Math.atan2(dx,dz),0,'YXZ')
  bolt.scale.set(width,width,distance)
  return bolt
}

export async function lightningEffects(scene,game){
  const pools=await lightningPools(scene)
  const start=new T.Vector3(),end=new T.Vector3()
  return (visible,reduced,flight=game)=>{
    const team=game.player.team
    for(const s of flight.shots){
      if(!s.thunder||!visible(s)||!inSight(game,s,team))continue
      const p=rangedPoint(s)
      start.set(s.boltX,s.boltHeight,s.boltY)
      end.set(p.x,s.height,p.y)
      arc(pools,start,end,Math.min(.65,(flight.time-s.flyAt)*1.5),'#9ffaff',Math.floor(s.flyAt*30),reduced)
    }
    for(const f of game.fx){
      if(f.kind!=='bolt'||!visible(f.p)&&!visible(f.end))continue
      if(!inSight(game,f.p,team)&&!inSight(game,f.end,team))continue
      start.set(f.p.x,f.height??1,f.p.y)
      end.set(f.end.x,1,f.end.y)
      arc(pools,start,end,(game.time-f.start)/f.duration,f.color,Math.floor(Math.abs(f.p.x+f.p.y)),reduced)
    }
    for(const pool of pools)pool.finish()
  }
}
