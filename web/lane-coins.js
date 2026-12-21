import * as T from './lib/three.module.min.js'
import {pickupRemaining} from './roaming.js'
import {animate} from './models.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export async function laneCoins(scene,g){
  const [{parts:[coin],born,idle},map]=await Promise.all([
    fetch('assets/lane-coin.json').then(r=>r.json()),
    new T.TextureLoader().loadAsync('assets/lane-coin.png')
  ])
  // All 44 vertices are rigidly bound to Bone001. Share its sampled
  // transform across draws without allocating a skeleton per pickup.
  const pool=effectPool(scene,coin,map,{transparent:false,depthWrite:true})
  const bone=new T.Object3D(),pose={bones:{[coin.bones[0]]:bone}}
  const bind=new T.Matrix4().set(...coin.bind[0])
  const duration=(born.rows.length-1)/born.rate
  const {player}=g

  return (visible,reduced)=>{
    function place(point,start,hit,lift=0){
      if(!visible(point)||!inSight(g,point,player.team))return
      const age=g.time-start
      const mesh=pool.take()
      const spawning=!reduced&&age<duration
      if(!spawning)bone.position.set(0,0,0)
      animate(pose,spawning?born:idle,reduced?0:spawning?age:age-duration)
      bone.updateMatrix()
      // Show a shorter flourish alongside the floating last-hit payout.
      const scale=hit?1.85*Math.min(1,(.85-age)*5):2.65
      const height=hit?1.15+age*1.8+lift:.86
      mesh.matrixAutoUpdate=false
      mesh.matrix.makeScale(-scale,scale,scale).setPosition(point.x,height,point.y)
        .multiply(bone.matrix).multiply(bind)
      mesh.matrixWorldNeedsUpdate=true
    }
    if(pickupRemaining(player))for(const drop of g.roaming[player.team].drops)place(drop,drop.start,false)
    if(!reduced)for(const fx of g.fx){
      const age=g.time-fx.start
      if(age>=.85)continue
      if(fx.fly){
        // Accelerate toward the moving recipient. The coin samples the
        // same Born clip as a pickup and is culled in unseen terrain.
        const k=(age/.85)**2
        place({x:fx.p.x+(player.x-fx.p.x)*k,y:fx.p.y+(player.y-fx.p.y)*k},
          fx.start,true,4*k*(1-k))
      }else if(fx.lastHit||fx.retrieved)place(fx.p,fx.start,true)
    }
    pool.finish()
  }
}
