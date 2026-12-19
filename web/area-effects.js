import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export const areaSpells=['execute','stun','intimidate','disrupt']

function sample(clip,age){
  const frame=Math.min(clip.frames.length-1,Math.max(0,age*clip.rate))
  const i=Math.floor(frame),a=clip.frames[i],b=clip.frames[i+1]||a
  return a.map((value,j)=>T.MathUtils.lerp(value,b[j],frame-i))
}

export async function areaEffects(scene,game){
  const loader=new T.TextureLoader()
  const [{models,blades,spiral},band,fire,ice]=await Promise.all([
    fetch('assets/area-spells.json').then(r=>r.json()),
    ...['healing-band','arthur-trail','kaizer-trail'].map(name=>loader.loadAsync('assets/'+name+'.png'))
  ])
  const pools={}
  for(const [key,map] of Object.entries({rim:band,shock:ice,spiral:band,sweep:fire,slash:fire})){
    map.wrapS=map.wrapT=T.RepeatWrapping
    pools[key]=effectPool(scene,models[key],map,{blending:T.AdditiveBlending})
  }
  function place(name,p,height,size,angle,alpha,color,offset){
    const mesh=pools[name].take(alpha)
    mesh.position.set(p.x,height,p.y)
    mesh.rotation.set(-Math.PI/2,angle,0,'YXZ')
    mesh.scale.setScalar(size)
    mesh.material.color.set(color)
    if(offset!=null){
      // Simultaneous casts need independent UV offsets.
      if(!mesh.userData.scroll)mesh.userData.scroll=mesh.material.map=mesh.material.map.clone()
      mesh.material.map.offset.x=offset
    }
    return mesh
  }
  return (visible,reduced)=>{
    for(const fx of game.fx){
      if(!fx.areaSpell||!visible(fx.p)||!inSight(game,fx.p,game.player.team))continue
      const age=game.time-fx.start,t=age/fx.duration
      const fade=Math.min(1,(1-t)*2),progress=reduced?1:1-(1-t)**3
      const {p,r,color}=fx
      switch(fx.areaSpell){
        case 'stun':
          place('shock',p,.26,r*(.45+.55*progress)/2.1,reduced?0:t,.95*fade,0xffffff)
          place('rim',p,.16,2*r,0,.72*fade,color)
          break
        case 'execute':{
          const [yaw,a,b]=sample(blades,age)
          const angle=reduced?0:yaw*Math.PI/180
          place('sweep',p,.7,r/1.77,-angle,.85*fade,0xffffff)
          for(const [i,offset] of [a,b].entries())
            place('slash',p,.3+i*.15,r/.41,angle+i*Math.PI,.92*fade,0xffffff,reduced?0:offset)
          break
        }
        case 'intimidate':{
          const [size,offset,opacity]=sample(spiral,age)
          const mesh=place('spiral',p,.18,(reduced?1:size/5.94)*r/.69,
            reduced?0:offset*Math.PI,opacity*1.5,color)
          mesh.scale.z=6.45
          place('rim',p,.14,2*r,0,.6*fade,color)
          break
        }
        case 'disrupt':
          place('rim',p,.2,2*r,0,fade,color)
          place('rim',p,reduced?2:.3+4*t,1.45*r,0,.9*fade,color)
          break
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
