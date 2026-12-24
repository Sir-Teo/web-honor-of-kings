import * as T from './lib/three.module.min.js'
import {particleBatch} from './particle-batch.js'
import {particleAngle,particleFrame,curveValue} from './particle-frame.js'
import {effectPool,spriteTile} from './effect-pool.js'
import {origin} from './trail-origin.js'
import {rallySpeed} from './roaming.js'

export async function rallyEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const [data,light,sheet]=await Promise.all([
    fetch('assets/rally.json').then(r=>r.json()),
    loader.loadAsync('assets/level-glow_shan.png'),
    game.settings.quality!=='eco'&&loader.loadAsync('assets/rally-smoke.png')
  ])
  return rallyBatches(scene,game,camera,data,light,sheet)
}

const facing=u=>u.runYaw??Math.atan2(u.face.x,u.face.y)

export function rallyBatches(scene,game,camera,{glow,smoke},light,sheet){
  const lights=particleBatch(scene,'Rally glow',light,{additive:true,depthTest:false,capacity:16})
  const puffs=sheet&&effectPool(scene,smoke.part,sheet,{depthTest:false})
  const center=new T.Vector3(),tracks=new WeakMap()
  const motion={life:glow.life,angle:0}
  const decay=-60*Math.log1p(-smoke.dampen)

  function halo(p,yaw,age,gain){
    const frame=particleFrame(glow,age)
    if(!frame)return
    const offset=glow.forward-particleAngle(motion,age,glow.velocity)
    center.set(p.x+Math.sin(yaw)*offset,glow.height,p.y+Math.cos(yaw)*offset)
    lights.add(center,camera.quaternion,frame.width,frame.height,0,frame.rgb,frame.alpha*gain)
  }

  // Smoke follows the hero. Sample each particle from its birth index so
  // rewinding the playhead reproduces its size, rotation and atlas cell.
  function smokeRing(p,yaw,birth,age,seed,gain){
    const t=birth/smoke.span
    function pick(lo,hi){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      return lo+(hi-lo)*seed/4294967296
    }
    const range=([lo,hi])=>pick(curveValue(lo,t),curveValue(hi,t))
    const phase=age/range(smoke.lifetime)
    const frame=particleFrame(smoke,phase)
    if(!frame)return
    const mesh=puffs.take(frame.alpha*gain)
    spriteTile(mesh,sheet,smoke,phase,false,false)
    mesh.material.color.fromArray(frame.rgb).multiplyScalar(1/255)
    const speed=curveValue(smoke.speed,t)
    const travel=smoke.cap*age+(speed-smoke.cap)*(-Math.expm1(-decay*age))/decay
    const offset=smoke.forward-travel
    mesh.position.set(p.x+Math.sin(yaw)*offset,smoke.height,p.y+Math.cos(yaw)*offset)
    const [x,y,z]=smoke.angles
    mesh.rotation.set(pick(...x),yaw+Math.PI+pick(...y),pick(...z)+smoke.spin*age,'YXZ')
    mesh.scale.set(...smoke.axes.map(range)).multiplyScalar(frame.width)
  }

  return (hidden,visible,point,reduced,time=game.time)=>{
    for(const u of game.heroes){
      const start=u.rallyAt
      if(!u.hp||!(u.rallyUntil>time&&time>=start)||hidden.has(u)||!visible(u)){
        tracks.delete(u)
        continue
      }
      const p=point(u),yaw=p.runYaw??facing(u)
      const gain=.6+.4*rallySpeed(u,time)/u.rallyPeak
      if(reduced){
        tracks.delete(u)
        halo(p,yaw,0,1)
        continue
      }
      let track=tracks.get(u)
      if(track?.start!==start||time<track.time||time-track.time>=glow.life){
        track={start,marks:[],time}
        tracks.set(u,track)
      }
      const dt=time-track.time,elapsed=time-start
      const walking=dt>0&&Math.hypot(p.x-track.x,p.y-track.y)<=p.runDistance-track.stride+1e-5
      // The world-space light bursts once per loop alongside the steady
      // emitter. Merge by time, keeping at most the mobile particle cap.
      let burst=Math.floor(elapsed/glow.span),tick=Math.floor(elapsed*glow.rate)
      for(let n=0;n<glow.limit;n++){
        const pulse=burst*glow.span>=tick/glow.rate
        if(!pulse&&!tick)break
        const slot=pulse?burst%glow.limit:glow.limit+tick%glow.limit
        const birth=pulse?burst--*glow.span:tick--/glow.rate
        const age=elapsed-birth
        if(age>=glow.life||birth<0)break
        const mark=origin(track.marks,slot,start+birth,u.replayRallyPath,track,p,time,walking?dt:0,yaw)
        halo(mark,u.replayRallyPath?facing(mark):mark.yaw,age,gain)
      }
      track.x=p.x;track.y=p.y;track.stride=p.runDistance;track.time=time
      if(!puffs)continue
      const last=Math.floor(elapsed*smoke.rate)
      for(let i=Math.max(1,last-smoke.limit+1);i<=last;i++){
        const birth=i/smoke.rate
        smokeRing(p,yaw,birth,elapsed-birth,Math.round(start*1000)+u.hero.id*31+i*1297,gain)
      }
    }
    lights.finish()
    if(puffs)puffs.finish()
  }
}
