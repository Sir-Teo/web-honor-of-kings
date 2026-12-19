import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export async function wuyanPools(scene){
  const loader=new T.TextureLoader()
  const [data,trail,charge,impact,glow]=await Promise.all([
    fetch('assets/wuyan.json').then(r=>r.json()),
    ...['arthur-trail','arthur-charge','hammer-impact','ember'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={}
  for(const [key,map] of Object.entries({dash:charge,rim:impact,warning:trail,shock:trail,ground:glow,sweep:trail,head:charge})){
    pools[key]=effectPool(scene,data[key],map,{blending:T.AdditiveBlending})
  }
  return pools
}

// Spell3's hammer passes forward once every twelve frames at 30 fps.
export function spinLayers(place,phase,alpha){
  place('ground',.12,3.96,.42*alpha,phase)
  place('sweep',.32,4.95,.8*alpha,phase)
  place('head',1.1,8,.85*alpha,phase+Math.PI/2)
}

export async function wuyanEffects(scene,game){
  const pools=await wuyanPools(scene)
  function place(p,key,y,size,opacity,yaw=0,pitch=-Math.PI/2){
    const mesh=pools[key].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(pitch,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
  }
  return (hidden,visible,reduced)=>{
    const t=game.time
    for(const u of game.heroes){
      if(u.hero.id!==117||!u.hp||hidden.has(u)||!visible(u))continue
      const {hammerDash:dash,quake,hurricane:spin}=u
      if(dash){
        const k=Math.min(1,3*(dash.end-t)/dash.duration)
        place(u,'dash',1.1,26,k,Math.atan2(dash.dir.x,dash.dir.y)+Math.PI,0)
      }
      if(quake){
        const a=(t-quake.start)/(quake.end-quake.start)
        place(quake.center,'warning',.13,25,.5+.5*a)
        place(quake.center,'rim',.15,35,.3+.5*a)
      }
      if(spin){
        const phase=Math.atan2(spin.face.x,spin.face.y)+(reduced?0:(t-spin.start)*5*Math.PI)
        spinLayers(place.bind(null,u),phase,1)
      }
    }
    for(const f of game.fx){
      if(f.kind!=='hammer'||f.mech||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const a=(t-f.start)/f.duration
      place(f.p,'shock',.22,2*f.r*(reduced?1:.2+.8*Math.sqrt(a)),1-a)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
