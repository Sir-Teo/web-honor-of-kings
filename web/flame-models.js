import {beamGuard} from './beam.js'
import {rangedHeight} from './ranged.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {shape} from './aim.js'
import {inSight} from './vision.js'
import {flameLayers} from './flame-layers.js'

export async function flamePools(scene,low=false){
  const loader=new T.TextureLoader()
  const names=['cinder','blaze','bow-light','contact-bolt','cinders-spiral']
  if(!low)names.push('barrage-halo','cinders-flame','cinders-mask','level-glow_shan')
  const [data,...images]=await Promise.all([
    fetch('assets/flames.json').then(r=>r.json()),
    ...names.map(n=>loader.loadAsync('assets/'+n+'.png'))
  ])
  const [fire,streak,light]=images
  const add={blending:T.AdditiveBlending}
  const balls=effectPool(scene,data.ball,fire,{opacity:.96})
  const shields=effectPool(scene,data.shield,fire,{...add,opacity:.47})
  const cores=effectPool(scene,data.core,light,add)
  // Keep the bright section of the streak across the full channel.
  const shaft=streak.clone()
  shaft.offset.x=.43;shaft.repeat.x=.52
  const beams=effectPool(scene,data.beam,shaft,add)
  return flameLayers(scene,{balls,shields,cores,beams},data,low,Object.fromEntries(names.map((n,i)=>[n,images[i]])))
}

export async function flameModels(scene,game,camera){
  const {pools,orb,vortex}=await flamePools(scene,game.settings.quality==='eco')
  const {balls,shields,cores,beams}=pools
  const up=new T.Vector3(0,1,0),direction=new T.Vector3()
  return (hidden,visible,flight,reduced)=>{
    const t=game.time,team=game.player.team
    for(const shot of flight.shots){
      if(shot.launch||shot.u.hero?.id!==142||!visible(shot)||!inSight(game,shot,team))continue
      const ball=balls.take()
      ball.position.set(shot.x,rangedHeight(shot),shot.y)
      ball.rotation.set(0,Math.atan2(shot.v.x-shot.x,shot.v.y-shot.y),flight.time*11,'YXZ')
      ball.scale.setScalar(2.8)
    }
    for(const p of flight.fireballs)
      orb(p.x,p.height,p.y,p.age,p.slot?2.6:1.38,camera.quaternion,reduced,p.v)
    for(const c of game.cinders){
      if(!visible(c)||!inSight(game,c,team))continue
      vortex(c.x,c.y,flight.time-c.start,1,reduced)
    }
    for(const u of game.heroes){
      if(hidden.has(u)||!u.hp)continue
      const age=t-u.beamStart
      if(beamGuard(u,t)){
        const shell=shields.take()
        shell.position.set(u.x,1.35,u.y)
        shell.rotation.y=age*2.4
        shell.scale.setScalar(3.9)
      }
      if(!(u.beam>t))continue
      const {reach,width}=shape(u.hero,2)
      direction.set(u.face.x,0,u.face.y)
      // Both particle meshes run along +Y. Keep the far end on the last
      // damage point as the player rotates the channel.
      for(const [pool,length,radius] of [[beams,.598,.071],[cores,.595,.04]]){
        const ray=pool.take()
        ray.position.set(u.x,1.25,u.y).addScaledVector(direction,1)
        ray.quaternion.setFromUnitVectors(up,direction)
        ray.rotateY(age*(pool===beams?4:-6))
        const scale=width*(pool===beams?1:.69)*(1+.06*Math.sin(age*38))/radius
        ray.scale.set(scale,(reach-1)/length,scale)
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
