import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {loadPulse,loadRotor} from './mech-spin.js'

export async function mechPools(scene,quality){
  const loader=new T.TextureLoader()
  const base=fetch('assets/liu-shan.json').then(r=>r.json())
  const [data,rotor,pulse,light,ring,impact,trail]=await Promise.all([
    base,base.then(d=>loadRotor(scene,d.rotor,quality,loader)),
    base.then(d=>loadPulse(scene,d.rotor.pulse,quality,loader)),
    ...['kaizer-trail','thunder-ring','hammer-impact','arthur-trail'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={rotor,pulse}
  for(const [name,map] of Object.entries({charge:light,warning:ring,ground:impact,claw:trail})){
    pools[name]=effectPool(scene,data[name],map,{blending:T.AdditiveBlending})
  }
  return pools
}

export async function mechEffects(scene,game,camera){
  const pools=await mechPools(scene,game.settings.quality)
  function place(name,p,y,yaw,size,opacity){
    const m=pools[name].take(opacity)
    m.position.set(p.x,y,p.y)
    m.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    m.scale.setScalar(size)
    return m
  }
  return (hidden,visible,displayPoint=u=>u,now=game.time,reduced=false)=>{
    const t=game.time
    for(const u of game.heroes){
      if(u.hero.id!==114||hidden.has(u)||!visible(u))continue
      if(u.overcharge>t&&u.shield>0)place('charge',displayPoint(u),1.6,3*t,6,.55)
      if(u.mechJump)place('warning',u.mechJump,.13,0,3,.45+.7*(t-u.mechJump.start))
      if(u.mechSpin){
        const {start,face}=u.mechSpin
        pools.rotor.draw(now-start,displayPoint(u),Math.atan2(face.x,face.y),reduced)
      }
    }
    for(const f of game.fx){
      if(!f.mech||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      if(f.kind==='hammer')place('ground',f.p,.16,0,3+1.1*a,1-a*a)
      if(f.kind==='ring')pools.pulse.draw(now-f.start,f.p,camera,reduced)
      if(f.kind==='sector'){
        const p={x:f.p.x+2.6*f.end.x,y:f.p.y+2.6*f.end.y}
        place('claw',p,1.1,-Math.atan2(f.end.y,f.end.x)+a*3,.6+.22*a,1-a)
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
