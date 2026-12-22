import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {trailStrip} from './meteor-storm.js'
import {trailPositions} from './song-frame.js'
import {particleFrame} from './particle-frame.js'
import {inSight} from './vision.js'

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

export function visibleTrail(shot,now,life,seen){
  const path=shot.towerPath,points=[]
  if(!path?.length)return points
  points.push({x:shot.x,y:shot.height,z:shot.y,t:now})
  for(let i=path.length-1;i>=0;i--){
    const p=path[i]
    if(p.t>=now)continue
    if(!seen({x:p.x,y:p.z}))break
    points.push(p)
    if(p.t<=now-life)break
  }
  return points.reverse()
}

const blend={blending:T.AdditiveBlending}
function ribbons(scene,layer,map){
  const strip=trailStrip(layer.trail),widths=[]
  strip.name=layer.name+'_trail'
  for(let i=0;i<strip.position.length;i+=6)widths.push(strip.position[i+3]-strip.position[i])
  // Vertex positions are unique to one flight. Do not share a dynamic
  // geometry between two towers firing the same color and tier.
  const slots=[]
  let used=0
  return {
    draw(points,now,facing){
      if(points.length<2)return
      if(used===slots.length){
        const mesh=effectPool(scene,strip,map,blend).take()
        mesh.frustumCulled=false
        slots.push(mesh)
      }
      const mesh=slots[used++],attr=mesh.geometry.attributes.position
      mesh.visible=true
      trailPositions(points,now,Math.min(now-points[0].t,layer.trail.life),widths,attr.array,facing)
      attr.needsUpdate=true
    },
    finish(){
      for(let i=used;i<slots.length;i++)slots[i].visible=false
      used=0
    }
  }
}

const quad={position:[-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0],
  uv:[0,0,1,0,0,1,1,1],index:[0,1,2,2,1,3]}

export async function towerShots(scene,game,camera){
  const loader=new T.TextureLoader()
  const texture=name=>loader.loadAsync('assets/'+name+'.png')
  const [data,trail]=await Promise.all([
    fetch('assets/tower-shot.json').then(r=>r.json()),
    game.settings.quality==='eco'?null:texture('tower-shot-trail').catch(()=>null)
  ])
  const teams=await Promise.all(['blue','red'].map(async key=>{
    const {shots,charge}=data[key]
    const [map,glow]=await Promise.all([texture('defense-'+key),texture('defense-charge-'+key)])
    const pool=(layer,image)=>effectPool(scene,{...quad,name:layer.name},image,blend)
    return {charge,light:pool(charge,glow),stages:shots.map(layer=>({
      layer,head:pool(layer,map),tail:trail&&ribbons(scene,layer,trail)
    }))}
  }))
  const facing=new T.Vector3(),direction=new T.Vector3(),inverse=new T.Quaternion()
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
      m.position.set(d.x,3,d.y).addScaledVector(facing,-1.4)
      m.quaternion.copy(camera.quaternion)
      m.rotateZ(-charge.angle)
      m.scale.setScalar(f.width)
      const c=f.rgb.map(n=>n/255)
      m.material.color.setRGB(...c,T.SRGBColorSpace).multiplyScalar(charge.tint[0])
    }
    for(const s of flight.shots){
      if(s.towerAt==null||now+1e-8<s.flyAt||!visible(s))continue
      const {layer,head,tail}=teams[Number(s.u.team!==game.player.team)].stages[s.towerStage]
      if(tail&&!reduced)tail.draw(visibleTrail(s,now,layer.trail.life,seen),now,facing)
      const age=Math.max(0,now-(s.flyAt??s.towerAt))
      const frames=reduced?[particleFrame(layer,0)]:boltFrames(layer,age)
      // A turn belongs to the flight, even if the target has since
      // teleported or left sight. Use the projectile's last actual step.
      const last=s.towerPath.at(-1)
      if(last)direction.set(s.x-last.x,s.height-last.y,s.y-last.z)
      else direction.set(s.v.x-s.x,1-s.height,s.v.y-s.y)
      direction.normalize()
      const {x,y}=direction.applyQuaternion(inverse)
      const angle=Math.atan2(-y,-x)
      direction.applyQuaternion(camera.quaternion)
      for(const f of frames){
        const m=head.take(f.alpha)
        const length=f.width*layer.stretch
        const offset=Math.min(layer.offset,age*s.speed,Math.max(0,s.height-1)*3)
        m.position.set(s.x,s.height,s.y).addScaledVector(direction,-offset)
        m.quaternion.copy(camera.quaternion)
        m.rotateZ(angle)
        m.scale.set(length,f.width,1)
        m.material.color.setRGB(...f.rgb.map(n=>n/255),T.SRGBColorSpace)
      }
    }
    for(const {light,stages} of teams){
      light.finish()
      for(const {head,tail} of stages){
        head.finish()
        tail?.finish()
      }
    }
  }
}
