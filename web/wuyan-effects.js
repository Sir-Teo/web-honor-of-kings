import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {warningClips} from './assets/wuyan-warning.js'
import {warningLayers} from './wuyan-warning.js'

export async function wuyanPools(scene){
  const loader=new T.TextureLoader()
  const [data,trail,charge,glow,ally,enemy]=await Promise.all([
    fetch('assets/wuyan.json').then(r=>r.json()),
    ...['arthur-trail','arthur-charge','ember'].map(k=>loader.loadAsync('assets/'+k+'.png')),
    ...[warningClips.ally,warningClips.enemy].map(clip=>loader.loadAsync('assets/'+clip.file))
  ])
  const pools={
    rim:effectPool(scene,data.rim,ally),
    enemyRim:effectPool(scene,{...data.rim,name:data.rim.name+'_E'},enemy)
  }
  for(const [key,map] of Object.entries({dash:charge,warning:trail,shock:trail,ground:glow,sweep:trail,head:charge})){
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
    return mesh
  }
  return (hidden,visible,reduced)=>{
    const t=game.time
    for(const u of game.heroes){
      if(u.hero.id!==117||!u.hp)continue
      const {hammerDash:dash,quake,hurricane:spin}=u
      if(quake&&visible(quake.center)&&inSight(game,quake.center,game.player.team))
        warningLayers(place.bind(null,quake.center),u.team!==game.player.team,t-quake.start)
      if(hidden.has(u)||!visible(u))continue
      if(dash){
        const k=Math.min(1,3*(dash.end-t)/dash.duration)
        place(u,'dash',1.1,26,k,Math.atan2(dash.dir.x,dash.dir.y)+Math.PI,0)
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
