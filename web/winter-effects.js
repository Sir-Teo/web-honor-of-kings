import {rangedHeight} from './ranged.js'
import {effectPool} from './effect-pool.js'
import * as T from './lib/three.module.min.js'
import {inSight} from './vision.js'
import {winterInterval,winterPulses} from './zhaojun.js'

// The final two frames hold at ground level. Align first contact with damage.
export function fallPhase(age,fall){
  const contact=fall.rows.length-2
  const n=Math.floor((age+contact/fall.rate+1e-9)/winterInterval)
  if(n<0||n>=winterPulses)return null
  const dt=age-n*winterInterval
  if(dt>.14)return null
  const frame=Math.max(0,Math.min(contact,contact+dt*fall.rate))
  const i=Math.floor(frame),a=fall.rows[i],b=fall.rows[i+1]
  const sample=j=>a[j]+(b[j]-a[j])*(frame-i)-fall.rows[contact][j]
  return {height:sample(1),depth:sample(2),scale:Math.min(1,1-dt/.14),pulse:n}
}

export function dropShard(mesh,fall,phase,x,z,size,travel){
  const angle=phase.pulse*2.4
  mesh.position.set(x+Math.sin(angle)*phase.depth*travel,phase.height*travel,z+Math.cos(angle)*phase.depth*travel)
  mesh.quaternion.fromArray(fall.rotation)
  mesh.rotateOnWorldAxis(up,angle)
  mesh.scale.setScalar(size*phase.scale)
  // Anchor the point of the tilted shard to the sampled path.
  mesh.translateY(1.338726*mesh.scale.y)
}
const up=new T.Vector3(0,1,0)

export async function winterPools(scene){
  const loader=new T.TextureLoader()
  const [data,boltMap,iceMap]=await Promise.all([
    fetch('assets/winter.json').then(r=>r.json()),
    loader.loadAsync('assets/winter-bolt.png'),loader.loadAsync('assets/winter-ice.png')
  ])
  const bolts=effectPool(scene,data.bolt,boltMap,{blending:T.AdditiveBlending})
  const ice=effectPool(scene,data.ice,iceMap,{opacity:.82})
  return {pools:{bolts,ice},fall:data.fall}
}

export async function winterEffects(scene,game){
  const {pools:{bolts,ice},fall}=await winterPools(scene)
  const forward=new T.Vector3(-1,0,0),direction=new T.Vector3()
  return (hidden,visible)=>{
    const t=game.time,team=game.player.team
    for(const shot of game.shots){
      if(shot.launch||shot.u.hero?.id!==152||!visible(shot)||!inSight(game,shot,team))continue
      const dx=shot.v.x-shot.x,dy=shot.v.y-shot.y,d=Math.hypot(dx,dy)||1
      const offset=(shot.offset||0)*Math.min(.66,d*.27)
      const mesh=bolts.take()
      mesh.position.set(shot.x-dy/d*offset,rangedHeight(shot)+offset*.48,shot.y+dx/d*offset)
      mesh.quaternion.setFromUnitVectors(forward,direction.set(dx/d,0,dy/d))
      mesh.scale.setScalar(shot.ice?1.84:1.45)
    }
    for(const u of game.units){
      if(!(u.frozen>t)||hidden.has(u)||!visible(u))continue
      const size=(u.hero?1:.64)*Math.min(1,(u.frozen-t)*6)
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5,mesh=ice.take()
        mesh.position.set(u.x+.62*Math.sin(a)*size,.7*size,u.y+.62*Math.cos(a)*size)
        mesh.rotation.set(.27,a,0,'YXZ')
        mesh.scale.set(1.6*size,(i%2?1.45:1.1)*size,1.6*size)
      }
    }
    for(const f of game.fx){
      if(f.kind!=='winter'||!visible(f.p)||f.caster.life!==f.life)continue
      const phase=fallPhase(t-f.start,fall)
      if(!phase)continue
      const landed=f.pulse===phase.pulse
      const candidates=landed?f.impacts:game.enemies(f.caster,f.r,f.p)
      for(const point of candidates){
        const u=landed?point.unit:point
        if(!u.hp||hidden.has(u)||!visible(point)||u.kind==='tower'||u.kind==='base'||u.invulnerable>t)continue
        const mesh=ice.take()
        dropShard(mesh,fall,phase,point.x,point.y,u.hero||u.boss?1.05:.7,1)
        mesh.scale.x*=1.5
        mesh.scale.z*=1.5
      }
    }
    bolts.finish()
    ice.finish()
  }
}
