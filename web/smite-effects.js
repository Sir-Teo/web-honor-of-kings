import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {curveValue,particleFrame} from './particle-frame.js'
import {particleBatch} from './particle-batch.js'
import {inSight} from './vision.js'

// Choose the five fire particles once. Seeking a replay or skipping an
// offscreen cast must not change the sequence or touch the combat RNG.
function flames(layer){
  let seed=421
  const pick=([a,b])=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return T.MathUtils.lerp(a,b,seed/4294967296)
  }
  return Array.from({length:layer.count},(_,i)=>({
    ...layer,life:pick(layer.lifetime),angle:pick(layer.angle),size:pick(layer.size),
    delay:layer.delay+(i+1)/layer.rate,offset:layer.offset.map((p,j)=>p+layer.box[j]*pick([-.5,.5]))
  }))
}

export async function smiteEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const high=game.settings.quality!=='eco'
  const load=name=>loader.loadAsync('assets/'+name+'.png')
  const [clip,map,light,burst,fire]=await Promise.all([
    fetch('assets/smite.json').then(r=>r.json()),load('smite'),
    load('smite-flare'),high&&load('sky-burst'),high&&load('smite-fire')
  ])
  const {mesh,frames,rate,impact,tint,gain}=clip
  const blades=effectPool(scene,mesh,map,{depthTest:false,
    color:new T.Color().fromArray(tint).multiplyScalar(gain)})
  function batch(name,map,key,order){
    const b=particleBatch(scene,'Smite '+name,map,{additive:true,depthTest:impact[key].depthTest})
    b.mesh.renderOrder=order
    return b
  }
  const flash=batch('flare',light,'flare',9)
  const rays=burst&&batch('burst',burst,'burst',7)
  const sparks=fire&&batch('fire',fire,'fire',10)
  const particles=sparks&&flames(impact.fire)
  // The field uses a larger blade than the prefab. Scale the particle
  // footprint with it and keep the contact light in front of big monsters.
  const scale=1.65
  const center=new T.Vector3(),forward=new T.Vector3()
  function draw(batch,layer,p,time,reduced){
    const age=time-layer.delay
    const frame=particleFrame(layer,age)
    if(!frame)return
    const [x,h,z]=layer.offset
    center.set(p.x+x,h+(layer.speed||0)*age,p.y+z)
    center.add(forward)
    const rgb=frame.rgb.map(c=>c*layer.gain)
    if(layer.frames){
      const tile=Math.floor(curveValue(layer.frames,age/layer.life)*layer.columns*layer.rows)
      const size=scale*frame.width*layer.size
      batch.add(center,camera.quaternion,size,size,layer.angle,rgb,frame.alpha,tile,layer.columns,layer.rows)
    }else{
      const size=scale*(reduced?1:frame.width)
      batch.add(center,camera.quaternion,size*layer.x,size*layer.y,layer.angle[1]*.38,rgb,frame.alpha)
    }
  }
  return (visible,reduced)=>{
    forward.set(0,0,3).applyQuaternion(camera.quaternion)
    for(const fx of game.fx){
      if(fx.kind!=='smite'||!visible(fx.p)||!inSight(game,fx.p,game.player.team))continue
      const age=game.time-fx.start
      if(age<0)continue
      if(age<(frames.length-1)/rate){
        const [height,alpha]=sample(clip,age)
        const blade=blades.take(alpha)
        // Plant the tip at the cast point, even after a monster disappears.
        blade.quaternion.copy(camera.quaternion)
        blade.position.set(fx.p.x,0,fx.p.y)
        blade.translateY(1.95+(reduced?frames.at(-1)[0]:height)*.72)
        blade.scale.setScalar(scale)
        blade.renderOrder=8
      }
      draw(flash,impact.flare,fx.p,age,reduced)
      if(rays&&!reduced){
        draw(rays,impact.burst,fx.p,age,false)
        for(const particle of particles)draw(sparks,particle,fx.p,age,false)
      }
    }
    blades.finish()
    flash.finish()
    if(rays){rays.finish();sparks.finish()}
  }
}
