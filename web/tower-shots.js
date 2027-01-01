import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {ribbons} from './trail-ribbon.js'
import {particleFrame} from './particle-frame.js'
import {inSight} from './vision.js'
import {stationArt} from './assets/station-bolts.js'
import {defenseCore,defenseBolt} from './defense-origin.js'

// A committed attack owns its charge, even if the tower retargets.
// The 450 ms particle overlaps the first 150 ms of the projectile.
export function chargeFrame(shot,t,layer){
  if(!shot.u.hp||shot.done||!shot.v.hp||shot.v.life!==shot.life)return
  return particleFrame(layer,t-shot.towerAt)
}

// The short looping emitter has a burst at zero and two live particles.
// Resolve both from release time so a paused frame or replay never flickers.
export function boltFrames(layer,age){
  const latest=Math.floor(age*layer.rate+1e-8),frames=[]
  for(let i=Math.max(0,latest-1);i<=latest;i++){
    const f=particleFrame(layer,Math.max(0,age-i/layer.rate))
    if(f)frames.push(f)
  }
  return frames
}

// Ribbons use Y for elevation and Z for the second map coordinate.
// Reuse their points between draws, never editing recorded flight samples.
function trailPoint(points,i,core,x,y,height,t,scratch){
  const p=points[i]??={}
  if(core){
    defenseBolt(core,x,y,height,scratch)
    p.x=scratch.x;p.y=scratch.height;p.z=scratch.y
  }else{
    p.x=x;p.y=height;p.z=y
  }
  p.t=t
}

export function visibleTrail(shot,now,life,seen,core,points=[],scratch={}){
  const path=shot.towerPath
  if(!path?.length){points.length=0;return points}
  trailPoint(points,0,core,shot.x,shot.y,shot.height,now,scratch)
  let count=1
  for(let i=path.length-1;i>=0;i--){
    const p=path[i]
    if(p.t>=now)continue
    scratch.x=p.x;scratch.y=p.z
    if(!seen(scratch))break
    trailPoint(points,count++,core,p.x,p.z,p.y,p.t,scratch)
    if(p.t<=now-life)break
  }
  points.length=count
  return points.reverse()
}

const blend={blending:T.AdditiveBlending}
const quad={position:[-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0],
  uv:[0,0,1,0,0,1,1,1],index:[0,1,2,2,1,3]}

// The red spring cycles faster than one flight. Resolve its two live
// particles from release time, including seeks across a burst boundary.
export function springFrames(layer,age){
  const frames=[]
  for(const at of layer.bursts){
    const elapsed=age-at
    if(elapsed<0)continue
    const f=particleFrame(layer,elapsed-layer.period*Math.floor(elapsed/layer.period))
    if(f)frames.push(f)
  }
  return frames
}

function stationEffects(scene,art,mask,trail,eco){
  const {name,core,glow,tip}=art
  const head=effectPool(scene,{...quad,name},mask,blend)
  const tails=[]
  for(const key of ['trail','tip']){
    if(!art[key]||eco&&key!==art.eco)continue
    const layer={name:key==='trail'?name:name+'_tip',trail:art[key]}
    tails.push({life:layer.trail.life,pool:ribbons(scene,layer,trail??mask)})
  }
  return {
    draw(s,now,reduced,origin,point,camera,facing,seen,points,scratch){
      if(!reduced)for(const {life,pool} of tails){
        pool.draw(visibleTrail(s,now,life,seen,origin,points,scratch),now,facing)
      }
      const age=Math.max(0,now-s.flyAt)
      function sprite(f){
        if(!f)return
        const m=head.take(f.alpha)
        m.position.set(point.x,point.height,point.y)
        m.quaternion.copy(camera.quaternion)
        m.scale.set(f.width,f.height,1)
        m.material.color.setRGB(...f.rgb.map(n=>n/255),T.SRGBColorSpace)
      }
      if(core)sprite(particleFrame(core,0))
      if(glow&&(!core||!eco&&!reduced)){
        if(glow.bursts&&!reduced){
          for(const f of springFrames(glow,age))sprite(f)
        }else sprite(particleFrame(glow,0))
      }
      // S_01 is made entirely of trails. Keep the leading point visible
      // on release and when motion is reduced.
      if(tip&&(reduced||!s.towerPath.length))sprite(particleFrame(tip,0))
    },
    finish(){
      head.finish()
      for(const {pool} of tails)pool.finish()
    }
  }
}

export async function towerShots(scene,game,camera){
  const loader=new T.TextureLoader()
  const texture=name=>loader.loadAsync('assets/'+name+'.png')
  const eco=game.settings.quality==='eco'
  const [data,trail,mask]=await Promise.all([
    fetch('assets/tower-shot.json').then(r=>r.json()),
    eco?null:texture('tower-shot-trail').catch(()=>null),
    texture('meteor-cast').catch(()=>null)
  ])
  const teams=await Promise.all(['blue','red'].map(async key=>{
    const {shots,charge}=data[key]
    const [map,glow]=await Promise.all([texture('defense-'+key),texture('defense-charge-'+key)])
    const pool=(layer,image)=>effectPool(scene,{...quad,name:layer.name},image,blend)
    const station=variant=>stationEffects(scene,stationArt[variant],mask??glow,trail,eco)
    return {charge,light:pool(charge,glow),base:station(key==='blue'?'L_01':'L_02'),
      fountain:station(key==='blue'?'S_01':'M_02'),stages:shots.map(layer=>({
      layer,head:pool(layer,map),tail:trail&&ribbons(scene,layer,trail)
    }))}
  }))
  const facing=new T.Vector3(),direction=new T.Vector3(),inverse=new T.Quaternion()
  const point={},previous={},trailPoints=[],sample={}
  const seen=p=>inSight(game,p,game.player.team)
  return (visible,flight,reduced)=>{
    const now=flight.time
    camera.getWorldDirection(facing)
    inverse.copy(camera.quaternion).invert()
    if(!reduced)for(const shot of flight.shots){
      const d=shot.u
      if(shot.towerAt==null||!visible(d))continue
      const {charge,light}=teams[Number(d.team!==game.player.team)]
      const f=chargeFrame(shot,now,charge)
      if(!f?.width||!seen(d))continue
      const m=light.take(f.alpha*charge.tint[3])
      // Bring the glow to the front of the tower without changing its
      // screen anchor. Otherwise the static mesh hides the center.
      const core=defenseCore(d)
      m.position.set(core.x,core.height,core.y).addScaledVector(facing,-.55)
      m.quaternion.copy(camera.quaternion)
      m.rotateZ(-charge.angle)
      m.scale.setScalar(f.width)
      const c=f.rgb.map(n=>n/255)
      m.material.color.setRGB(...c,T.SRGBColorSpace).multiplyScalar(charge.tint[0])
    }
    for(const s of flight.shots){
      if(s.towerAt==null&&!s.stationBolt||now+1e-8<s.flyAt||!visible(s))continue
      const team=teams[Number(s.u.team!==game.player.team)]
      const core=s.u.kind==='fountain'?null:defenseCore(s.u)
      if(core)defenseBolt(core,s.x,s.y,s.height,point)
      else{point.x=s.x;point.y=s.y;point.height=s.height}
      if(s.stationBolt){
        team[s.u.kind].draw(s,now,reduced,core,point,camera,facing,seen,trailPoints,sample)
        continue
      }
      const {layer,head,tail}=team.stages[s.towerStage]
      if(tail&&!reduced)tail.draw(visibleTrail(s,now,layer.trail.life,seen,core,trailPoints,sample),now,facing)
      const age=Math.max(0,now-(s.flyAt??s.towerAt))
      const frames=reduced?[particleFrame(layer,0)]:boltFrames(layer,age)
      // A turn belongs to the flight, even if the target has since
      // teleported or left sight. Use the projectile's last actual step.
      const last=s.towerPath.at(-1)
      if(last){
        defenseBolt(core,last.x,last.z,last.y,previous)
        direction.set(point.x-previous.x,point.height-previous.height,point.y-previous.y)
      }else direction.set(s.v.x-point.x,1-point.height,s.v.y-point.y)
      direction.normalize()
      const {x,y}=direction.applyQuaternion(inverse)
      const angle=Math.atan2(-y,-x)
      direction.applyQuaternion(camera.quaternion)
      for(const f of frames){
        const m=head.take(f.alpha)
        const length=f.width*layer.stretch
        const offset=Math.min(layer.offset,age*s.speed,Math.max(0,point.height-1)*3)
        m.position.set(point.x,point.height,point.y).addScaledVector(direction,-offset)
        m.quaternion.copy(camera.quaternion)
        m.rotateZ(angle)
        m.scale.set(length,f.width,1)
        m.material.color.setRGB(...f.rgb.map(n=>n/255),T.SRGBColorSpace)
      }
    }
    for(const {light,stages,base,fountain} of teams){
      light.finish()
      base.finish()
      fountain.finish()
      for(const {head,tail} of stages){
        head.finish()
        tail?.finish()
      }
    }
  }
}
