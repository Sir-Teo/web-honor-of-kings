import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export async function dajiPools(scene){
  const loader=new T.TextureLoader()
  const [data,heart,blast,charm]=await Promise.all([
    fetch('assets/daji.json').then(r=>r.json()),
    ...['heart','soul-blast','charm'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  // Sample the pink center of the APK sprite on the solid heart geometry.
  const pink=heart.clone()
  pink.repeat.set(.24,.22)
  pink.offset.set(.38,.4)
  pink.needsUpdate=true
  const pools={}
  for(const [name,map] of Object.entries({heart:pink,charm:pink,wave:blast,wake:blast,pulse:heart,cage:charm,swirl:blast,halo:heart})){
    pools[name]=effectPool(scene,data[name],map,map===pink?
      {transparent:false,depthWrite:true}:{blending:T.AdditiveBlending})
  }
  return pools
}

export async function dajiSpells(scene,game,camera){
  const pools=await dajiPools(scene)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  return (hidden,visible)=>{
    const t=game.time,seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const s of game.dajiShots){
      if(!seen(s))continue
      if(!s.i){
        const yaw=-Math.atan2(s.dy,s.dx)
        const wave=place('wave',s,1.1,yaw,s.width/.82,1)
        wave.scale.x*=1.35
        const wake=place('wake',s,1,yaw+Math.PI,4,.86)
        wake.scale.x=1.6
        continue
      }
      const big=s.i===1
      const dx=s.target.x-s.x,dy=s.target.y-s.y,d=Math.hypot(dx,dy)
      const travelled=(t-s.start)*32
      const lift=Math.sin(Math.PI*travelled/(travelled+d||1))
      const height=1.45+lift*(big?.5:.65+.27*(s.order%3))
      const mesh=place(big?'charm':'heart',s,height,0,big?5.6:4.2)
      mesh.quaternion.copy(camera.quaternion)
      mesh.rotateZ(.22*Math.sin(t*13+s.order))
      mesh.rotateX(-Math.PI/2)
      const halo=place('halo',s,height,0,big?35:26,.85)
      halo.quaternion.copy(camera.quaternion)
      halo.rotateZ(t*5)
    }
    for(const e of game.units){
      if(!(e.charmEnd>t&&e.stun>t&&e.captivated>t)||hidden.has(e)||!visible(e))continue
      place('cage',e,1.3,t*3,6.5,Math.min(.85,(e.charmEnd-t)*4))
    }
    for(const f of game.fx){
      if(f.kind!=='heartHit'||!seen(f.p))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      const r=f.r*(.5+.5*a)
      if(f.spell===0)place('pulse',f.p,.25,-a*5,r/.71,1-a)
      else place('swirl',f.p,.65,a*5,r/.07,1-a)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
