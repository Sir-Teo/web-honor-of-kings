import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {commonSkills} from './common.js'
import {guardSpeed} from './fountain.js'

export async function buffEffects(scene,game,camera,point=u=>u){
  const loader=new T.TextureLoader()
  const [data,wind,ice,ember]=await Promise.all([
    fetch('assets/buff-spells.json').then(r=>r.json()),
    ...['healing-streak','kaizer-trail','ember'].map(name=>loader.loadAsync('assets/'+name+'.png'))
  ])
  const options={blending:T.AdditiveBlending}
  wind.wrapS=T.RepeatWrapping
  wind.repeat.x=6
  const trails=effectPool(scene,data.trail,wind,options)
  const arcs=effectPool(scene,data.arc,ice,options)
  const lights=effectPool(scene,data.plane,ember,options)

  return (hidden,visible,reduced)=>{
    for(const u of game.heroes){
      const skill=commonSkills[u.common]
      if(hidden.has(u)||!visible(u))continue
      const active=skill?.timer&&u[skill.timer]>game.time+1e-8
      const running=active&&(u.common==='sprint'||u.common==='smite')
      const boost=guardSpeed(u,game.time)
      if(!active&&!boost)continue
      const {x,y}=point(u)
      const left=active?u[skill.timer]-game.time:0,age=skill.duration-left
      const alpha=Math.min(1,left*4)
      if((running||boost)&&u.moving&&!reduced){
        const tint=sample(data.run,running?age:game.time-u.spawnedAt)
        const opacity=running?alpha:boost*2
        for(const [i,{position,scale}] of data.trails.entries()){
          const trail=trails.take(.38*opacity*tint[i*4+3])
          trail.material.color.fromArray(tint,i*4)
          trail.rotation.y=Math.atan2(u.face.x,u.face.y)
          trail.scale.fromArray(scale)
          // Anchor the leading edge at the runner's feet in world units.
          trail.position.set(x,position[1],y)
          trail.translateZ(-1.91*scale[2])
        }
      }
      if(!active||running&&u.moving&&!reduced)continue
      if(u.common==='cleanse'){
        for(let i=0;i<4;i++){
          const arc=arcs.take(.8*alpha)
          arc.position.set(x,1.23,y)
          arc.scale.setScalar(2.4)
          arc.rotation.y=i*Math.PI/2+(reduced?0:age*3)
        }
      }else{
        const frenzy=u.common==='frenzy'
        const [offset]=frenzy&&!reduced?sample(data.glow,age):[0]
        const light=lights.take(alpha*(frenzy?.93:.58))
        light.position.set(x,.75,y)
        light.quaternion.copy(camera.quaternion)
        light.material.color.set(frenzy?0xff5136:0xffdc88)
        light.scale.setScalar(frenzy?35:24)
        if(frenzy){
          const flare=lights.take(alpha*.7)
          flare.position.set(x+offset,.9+offset,y)
          flare.quaternion.copy(camera.quaternion)
          flare.scale.setScalar(21)
        }
      }
    }
    trails.finish()
    arcs.finish()
    lights.finish()
  }
}
