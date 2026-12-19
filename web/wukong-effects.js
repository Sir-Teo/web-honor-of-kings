import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export async function wukongPools(scene){
  const loader=new T.TextureLoader()
  const [data,staff,trail,glow,spin,ray]=await Promise.all([
    fetch('assets/wukong.json').then(r=>r.json()),
    ...['cudgel','arthur-trail','ember','slam-vortex','arthur-charge'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={}
  for(const [name,map] of Object.entries({staff,guard:trail,block:trail,blast:trail,wave:glow,vault:ray,swing:spin})){
    pools[name]=effectPool(scene,data[name],map,name==='staff'?{}:{blending:T.AdditiveBlending})
  }
  return pools
}

export async function wukongEffects(scene,game){
  const pools=await wukongPools(scene)
  function place(name,p,y,yaw,size,height,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.set(size,size,height)
    return mesh
  }
  return (hidden,visible)=>{
    const t=game.time
    for(const u of game.heroes){
      if(u.hero.id!==167||hidden.has(u)||!visible(u))continue
      if(u.shroud>t){
        const left=u.shroud-t
        place('guard',u,.18,4*t,3.8,3.4,Math.min(1,left*5))
      }
    }
    for(const f of game.fx){
      if(!f.monkey||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const age=t-f.start,a=age/f.duration,fade=Math.min(1,(1-a)*3)
      if(a<0||a>=1)continue
      if(f.monkey==='slam'){
        // The staff runs along local Z, with its lower cap at -0.616.
        const scale=3.1*(1-.55*a*a)
        place('staff',f.end,.616*scale,age*6,scale,scale,fade)
        const r=f.r*(.32+.68*Math.sqrt(a))
        place('blast',f.p,.12,a*2,r,1.7,fade)
        place('wave',f.p,.16,-a*2,r,4*(1-a),fade*.85)
      }else if(f.monkey==='block'){
        place('block',f.p,.12,age*7,.5+.45*a,1.6,fade)
      }else{
        const dx=f.end.x-f.p.x,dz=f.end.y-f.p.y,yaw=-Math.atan2(dz,dx)
        if(f.monkey==='vault'){
          const mid={x:f.p.x+dx/2,y:f.p.y+dz/2}
          const arc=place('vault',mid,.3,yaw+Math.PI/2,34,1,(1-a)*.8)
          arc.scale.y=10*Math.hypot(dx,dz)
        }else{
          place('swing',f.p,1.1,yaw+a*3,10*f.r,1,fade)
        }
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
