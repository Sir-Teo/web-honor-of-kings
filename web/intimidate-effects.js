import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleBatch} from './particle-batch.js'
import {curveValue,linearValue} from './particle-frame.js'
import {origin} from './trail-origin.js'
import {commonSkills} from './common.js'
import {commonActions} from './assets/common-actions.js'

// Approximate the closing layer with a fade on both the guard and its rim.
export function guardOpacity(left){
  const {active,close,fade}=commonActions.intimidate
  return Math.max(0,Math.min(1,(close+fade-active+left*1000)/fade))
}

export function intimidateMaps(loader,game){
  return Promise.all([
    fetch('assets/intimidate.json').then(r=>r.json()),
    loader.loadAsync('assets/intimidate-spiral.png'),
    game.settings.quality!=='eco'&&loader.loadAsync('assets/intimidate-spark.png')
  ])
}

// The looping cone emits from its rim. Birth indices and the recorded walk
// path determine the entire trail, including on the first frame of a seek.
function particles(layer){
  let seed=819
  function pick([a,b]){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return T.MathUtils.lerp(a,b,seed/4294967296)
  }
  const rotation=new T.Quaternion().fromArray(layer.rotation)
  const axis=new T.Vector3(0,0,1).applyQuaternion(rotation)
  const count=Math.min(layer.limit,Math.ceil(layer.rate*commonSkills.intimidate.duration))
  const motes=Array.from({length:count},(_,i)=>{
    const yaw=pick([0,Math.PI*2])
    const offset=new T.Vector3(Math.cos(yaw),Math.sin(yaw),0).multiplyScalar(layer.radius)
      .applyQuaternion(rotation).add(new T.Vector3().fromArray(layer.position))
    return {offset,life:pick(layer.life),size:pick(layer.size),speed:pick(layer.speed),
      birth:layer.delay+(i+1)/layer.rate}
  })
  return {axis,motes,decay:-60*Math.log1p(-layer.dampen)}
}

export function intimidateGeometry(geometry,spiral){
  return {...geometry,rgba:spiral.alpha.flatMap(a=>[1,1,1,a])}
}

export function intimidateBatches(scene,game,camera,geometry,{spiral,spark},map,glow){
  const part=intimidateGeometry(geometry,spiral)
  const rings=effectPool(scene,{...part,name:'Intimidate guard'},map,{blending:T.AdditiveBlending})
  map.wrapS=map.wrapT=T.RepeatWrapping
  const lights=glow?particleBatch(scene,'Intimidate sparks',glow,{additive:true,capacity:16}):null
  const emitter=lights&&particles(spark)
  const tracks=new WeakMap(),center=new T.Vector3(),rgb=[0,0,0]
  const duration=commonSkills.intimidate.duration

  function trail(u,p,start,age,gain){
    const {axis,motes,decay}=emitter
    const time=game.time
    let track=tracks.get(u)
    if(track?.start!==start||time<track.time){
      track={start,marks:[],time}
      tracks.set(u,track)
    }
    const dt=time-track.time
    const walked=dt>0&&Math.hypot(p.x-track.x,p.y-track.y)<=p.runDistance-track.stride+1e-5
    const last=Math.min(motes.length,Math.floor((age-spark.delay)*spark.rate+1e-6))
    for(let i=last-1;i>=0;i--){
      const m=motes[i],elapsed=Math.max(0,age-m.birth),t=elapsed/m.life
      if(elapsed>spark.life[1])break
      if(t>=1)continue
      const from=origin(track.marks,i,start+m.birth,u.replayGuardPath,track,p,time,walked?dt:0)
      const speed=m.speed*Math.exp(-decay*elapsed)
      const width=m.size*curveValue(spark.width,t)
      const length=width*spark.stretch+speed*spark.velocity
      center.set(from.x,0,from.y).add(m.offset).addScaledVector(axis,(m.speed-speed)/decay+length*.5)
      for(let j=0;j<3;j++)rgb[j]=255*spark.gain*linearValue(spark.color,t,j+1)
      lights.add(center,camera.quaternion,width,length,0,rgb,gain*linearValue(spark.opacity,t))
    }
    track.x=p.x;track.y=p.y;track.time=time;track.stride=p.runDistance
  }

  return (hidden,visible,point,reduced,elevation)=>{
    for(const u of game.heroes){
      const left=u.guardUntil-game.time,age=duration-left
      if(!u.hp||!(left>1e-8&&age>=-1e-8)||hidden.has(u)||!visible(u)){
        tracks.delete(u)
        continue
      }
      const p=point(u),height=elevation(u,game.time),gain=guardOpacity(left)
      // Approximate the two scrolling material samples with independent
      // additive passes. Keep the stationary pass on low-motion displays.
      const single=reduced||!lights
      for(const layer of spiral.layers){
        const mesh=rings.take(gain*spiral.color[3]*(single?1.25:.95))
        if(mesh.material.map===map)mesh.material.map=map.clone()
        mesh.material.map.repeat.fromArray(layer.repeat)
        mesh.material.map.offset.y=reduced?0:(age*layer.speed*.1)%1
        const [r,g,b]=spiral.color
        mesh.material.color.setRGB(r,g,b,T.SRGBColorSpace).multiplyScalar(spiral.gain)
        mesh.position.fromArray(spiral.position)
        mesh.position.x+=p.x;mesh.position.z+=p.y;mesh.position.y+=height
        mesh.quaternion.fromArray(spiral.rotation)
        // Clear the local selection ring while retaining the source height.
        mesh.scale.fromArray(spiral.scale)
        mesh.scale.x*=2.25
        mesh.scale.y*=2.25
        if(single)break
      }
      if(reduced)tracks.delete(u)
      else if(lights)trail(u,p,u.guardUntil-duration,age,gain)
    }
    rings.finish()
    lights?.finish()
  }
}
