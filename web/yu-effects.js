import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {rangedHeight,rangedRise} from './ranged.js'
import {inSight} from './vision.js'

export async function yuPools(scene){
  const loader=new T.TextureLoader()
  const [data,arrow,light,glow,trail]=await Promise.all([
    fetch('assets/consort-yu.json').then(r=>r.json()),
    ...['bow-arrow','bow-light','luban-glow','kaizer-trail'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={}
  for(const [name,map] of Object.entries({bolt:arrow,glow,wake:light,winds:light,gust:trail,vault:trail,landing:light,hit:light})){
    pools[name]=effectPool(scene,data[name],map,{color:0x93ffac,blending:T.AdditiveBlending})
  }
  return pools
}

export async function yuEffects(scene,game){
  const pools=await yuPools(scene)
  function place(name,p,height,yaw,size,opacity,pitch=-Math.PI/2){
    const m=pools[name].take(opacity)
    m.position.set(p.x,height,p.y)
    m.rotation.set(pitch,yaw,0,'YXZ')
    m.scale.setScalar(size)
    return m
  }
  // The YuJi skill3 arrow points along local +Z.
  function bolt(p,h,dx,dy,size,rise=0){
    const yaw=Math.atan2(dx,dy)
    const pitch=-Math.atan2(rise,Math.hypot(dx,dy))
    place('bolt',p,h,yaw,size,1,pitch)
    place('glow',p,h,yaw,size,.85,pitch).scale.z*=1.6
    return yaw
  }
  return (hidden,visible,displayPoint=u=>u,flight=game,contacts)=>{
    const t=game.time,seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const u of game.heroes){
      if(u.hero.id!==174||hidden.has(u)||!visible(u))continue
      if(u.winds>t){
        const left=u.winds-t,fade=Math.min(1,left*5)
        place('winds',displayPoint(u),.38,left*5,2.15,.95*fade)
        place('gust',displayPoint(u),.8,-left*8,2.65,.95*fade)
      }
      if(u.oak){
        const {v,start,rate}=u.oak
        const {x,y}=displayPoint(u)
        const p={x:x+v.x,y:y+v.y},k=(t-start)*rate
        place('glow',p,1.75,t*5,.6+k,.9,0)
        place('wake',p,1.75,Math.atan2(v.x,v.y),1.2-.7*k,.8,0)
      }
      if(u.vault){
        const a=u.vault,age=t-a.start
        place('vault',displayPoint(u),.95,Math.atan2(u.face.x,u.face.y),3.8,.65,0)
        if(a.impact&&age<.66&&seen(a.impact))
          place('landing',a.impact,.12,0,1+4*(age-.3),(.66-age)*2.6)
      }
    }
    for(const b of game.oakBolts){
      if(!seen(b))continue
      const yaw=bolt(b,1.55,b.v.x,b.v.y,2.6)
      place('wake',b,1.55,yaw,1.35,.8,0)
    }
    for(const s of flight.shots){
      if(s.u.hero?.id!==174||s.launch||!seen(s))continue
      bolt(s,rangedHeight(s),s.v.x-s.x,s.v.y-s.y,s.yuBolt?1.9:s.dryad?1.1:1.4,rangedRise(s))
    }
    for(const f of game.fx){
      if(f.kind!=='yuHit'||contacts?.has(f.contactKey)||!seen(f.p))continue
      const a=(t-f.start)/f.duration
      place('hit',f.p,1,a*3,f.r*(.55+a),1-a)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
