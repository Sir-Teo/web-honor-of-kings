import {hitSweep,windupSweep} from './swing-effects.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {warriorEffects} from './warrior.js'

export async function kaizerPools(scene,quality){
  const loader=new T.TextureLoader()
  const [parts,blade,arc,trail,burst,surface,noise]=await Promise.all([
    fetch('assets/kaizer.json').then(r=>r.json()),
    ...['blade','arc','trail','burst'].map(n=>loader.loadAsync('assets/kaizer-'+n+'.png')),
    loader.loadAsync('assets/frost-wave.png'),loader.loadAsync('assets/193-mask.png')
  ])
  const pools={warrior:warriorEffects(scene,parts,surface,noise,trail,quality==='eco')}
  for(const [name,map] of Object.entries({cut:trail,armored:arc,slash:blade,arc,pulse:trail})){
    pools[name]=effectPool(scene,parts[name],map,name==='slash'?{}:{blending:T.AdditiveBlending})
  }
  pools.flash=effectPool(scene,parts.arc,burst,{blending:T.AdditiveBlending})
  pools.swordArc=effectPool(scene,parts.arc,arc,{blending:T.AdditiveBlending})
  pools.finisher=effectPool(scene,parts.finisher,trail,{blending:T.AdditiveBlending})
  pools.cut.swings=parts.swings
  return pools
}

export async function kaizerEffects(scene,game){
  const pools=await kaizerPools(scene,game.settings?.quality)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  return (hidden,visible,displayPoint=u=>u,now=game.time,reduced=false)=>{
    const t=game.time
    for(const u of game.heroes){
      if(!u.hp||u.hero.id!==193||hidden.has(u)||!visible(u))continue
      if(u.summoning>t||u.armorUntil>t)
        pools.warrior.draw(u.summoning>t?1+now-u.summoning:9+now-u.armorUntil,displayPoint(u),reduced)
    }
    windupSweep(pools,game,hidden,visible,displayPoint,now)
    for(const f of game.fx){
      if(f.sweep&&pools[f.sweep.kind]){
        hitSweep(f,pools,game,visible,now)
        continue
      }
      if(!f.kaizer||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      const fade=Math.min(1,(1-a)*3)
      if(f.kind==='ring'){
        const r=f.r*(.55+.45*Math.sin(a*Math.PI/2))
        place('pulse',f.p,.14,t*3,r/.73,fade*.78)
        if(f.kaizer==='transform'&&!reduced)place('flash',f.p,.2,t*2,r*35,fade*.5)
        continue
      }
      const up=f.kaizer==='launch',dir=up?-1:1
      const yaw=-Math.atan2(f.end.y-f.p.y,f.end.x-f.p.x)
      const angle=yaw+dir*(a-.5)*1.66
      const height=up?.4+1.75*a:1.38-.7*a
      // The bright edge spans five map units at scale 100. Match the
      // forward reach of this cut and retain the sword's own size.
      const reach=Math.hypot(f.end.x-f.p.x,f.end.y-f.p.y)
      const sweep=place('arc',f.p,height,angle*.25+yaw*.75+Math.PI/2,20*reach,fade)
      sweep.scale.x=14*reach
      const sword=place('slash',f.p,height,angle+Math.PI,2.12,fade)
      sword.position.x+=reach*.4*Math.cos(angle)
      sword.position.z-=reach*.4*Math.sin(angle)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
