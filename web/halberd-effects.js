import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {landing} from './lu-bu.js'

export async function halberdPools(scene){
  const loader=new T.TextureLoader()
  const [data,arena,trail,glow,soul]=await Promise.all([
    fetch('assets/lu-bu.json').then(r=>r.json()),
    ...['halberds','arthur-trail','ember','soul-blast'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={}
  for(const [name,map] of Object.entries({arena,rim:trail,warning:trail,impact:glow,blade:trail,slash:glow,soul,shield:soul,swing:trail})){
    pools[name]=effectPool(scene,data[name],map,name==='arena'?{}:{blending:T.AdditiveBlending})
  }
  return pools
}

export async function halberdEffects(scene,game){
  const pools=await halberdPools(scene)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  return (hidden,visible,models)=>{
    const t=game.time,seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const u of game.heroes){
      if(u.hero.id!==123||!u.hp)continue
      if(u.shield>0&&u.soulUntil===u.shieldUntil&&u.shieldUntil>t&&!hidden.has(u)&&visible(u)){
        const shield=place('shield',u,1.25,t*3,6.8,.3+.32*u.shield/u.soulSize)
        if(u.halberd)models.get(u)?.leapRoot?.getWorldPosition(shield.position)
      }
      if(u.halberd&&seen(u.halberd.to)){
        const progress=Math.min(1,(t-u.halberd.start)/landing)
        place('warning',u.halberd.to,.12,t*2,6/.46,.4+.6*progress)
      }
      if(!u.arena||!seen(u.arena.center))continue
      const p=u.arena.center,left=u.arena.until-t,age=6-left
      const rise=Math.min(1,age*5,left*3)
      // Halberd bases sit about 3.6 mesh units from the arena center.
      place('arena',p,-3.7*(1-rise),0,6/3.6,Math.min(1,rise*2))
      place('rim',p,.18,age*.45,13.4,.78*rise)
      if(age<.55){
        const a=age/.55
        place('impact',p,.2,age*3,3.2*Math.sqrt(a),1-a)
        place('swing',p,1.2,a*6.28,6.5,1-a)
      }
    }
    for(const f of game.fx){
      if(!f.halberd||!seen(f.p))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      const fade=Math.min(1,2*(1-a))
      if(f.halberd==='swing'){
        const yaw=Math.atan2(f.end.y-f.p.y,f.end.x-f.p.x)
        place('swing',f.end,1,-yaw+Math.PI*(a-.5),Math.hypot(f.end.x-f.p.x,f.end.y-f.p.y)+1,fade)
        continue
      }
      // Sector effects store the unit aim vector in end. Local +Y faces -Z.
      const yaw=-Math.PI/2-Math.atan2(f.end.y,f.end.x)
      if(f.halberd==='soul'){
        const fan=place('soul',f.p,.25,yaw,1,fade)
        fan.scale.set(15,7*(1-.8*a),1)
      }else{
        place('blade',f.p,.7,yaw,6/5.84,fade)
        place('slash',f.p,.5,yaw+Math.PI,14,.7*fade)
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
