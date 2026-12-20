import {rangedHeight} from './ranged.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {shape} from './aim.js'
import {inSight} from './vision.js'

export async function flamePools(scene){
  const loader=new T.TextureLoader()
  const [data,fire,streak,light]=await Promise.all([
    fetch('assets/flames.json').then(r=>r.json()),
    ...['cinder','blaze','bow-light'].map(n=>loader.loadAsync('assets/'+n+'.png'))
  ])
  const add={blending:T.AdditiveBlending}
  const balls=effectPool(scene,data.ball,fire,{opacity:.96})
  const shields=effectPool(scene,data.shield,fire,{...add,opacity:.47})
  const funnels=effectPool(scene,data.vortex,streak,{...add,opacity:.82})
  const cores=effectPool(scene,data.core,light,add)
  // Keep the bright section of the streak across the full channel.
  const shaft=streak.clone()
  shaft.offset.x=.43;shaft.repeat.x=.52
  const beams=effectPool(scene,data.beam,shaft,add)
  return {balls,funnels,shields,cores,beams}
}

export async function flameModels(scene,game){
  const {balls,funnels,shields,cores,beams}=await flamePools(scene)
  const up=new T.Vector3(0,1,0),direction=new T.Vector3()
  return (hidden,visible,flight=game)=>{
    const t=game.time,team=game.player.team
    for(const shot of flight.shots){
      if(shot.launch||shot.u.hero?.id!==142||!visible(shot)||!inSight(game,shot,team))continue
      const ball=balls.take()
      ball.position.set(shot.x,rangedHeight(shot),shot.y)
      ball.rotation.set(0,Math.atan2(shot.v.x-shot.x,shot.v.y-shot.y),flight.time*11,'YXZ')
      ball.scale.setScalar(2.8)
    }
    for(const p of game.fireballs){
      if(t<p.release||!visible(p)||!inSight(game,p,team))continue
      const ball=balls.take()
      ball.position.set(p.x,1.2,p.y)
      ball.rotation.set(0,Math.atan2(p.v.x,p.v.y),(t-p.release)*9,'YXZ')
      ball.scale.setScalar(p.slow?8:4.2)
    }
    for(const c of game.cinders){
      if(!visible(c)||!inSight(game,c,team))continue
      const age=t-c.start,size=Math.min(1,.35+age*5,(3-age)*4)
      const funnel=funnels.take()
      // The authored spiral rises along local Z.
      funnel.position.set(c.x,.16,c.y)
      funnel.rotation.set(-Math.PI/2,-age*4,0,'YXZ')
      funnel.scale.set(1.12*size,1.12*size,.76*size)
    }
    for(const u of game.heroes){
      if(!(u.beam>t)||hidden.has(u))continue
      const {reach,width}=shape(u.hero,2),age=t-u.beamStart
      if(u.shield>0&&u.shieldUntil===u.beam){
        const shell=shields.take()
        shell.position.set(u.x,1.35,u.y)
        shell.rotation.y=age*2.4
        shell.scale.setScalar(3.9)
      }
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
    balls.finish();funnels.finish();shields.finish();cores.finish();beams.finish()
  }
}
