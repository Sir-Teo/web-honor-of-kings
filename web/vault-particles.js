import {vaultFinish} from './vault-finish.js'
import * as T from './lib/three.module.min.js'
import {curveValue,particleAngle,particleFrame} from './particle-frame.js'
import {particleBatch} from './particle-batch.js'
import {doubleDuration} from './double-motion.js'
import {doubleSkin} from './assets/wukong-double.js'
import {approachDelay,approachDuration,vaultReach,vaultPreviewDuration} from './wukong.js'

const mix=([a,b],t)=>a+(b-a)*t
const up=new T.Vector3(0,1,0)
const horizontal=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)

// Emit by distance, including after a skipped frame. The end freezes at
// contact. A later vault or a replay seek cannot drag existing puffs along.
export function trailSamples(layer,age,distance,reduced,emit){
  const step=1/layer.distance
  const max=Math.min(vaultReach,distance)
  for(let i=1;i*step<=max+1e-6;i++){
    if(reduced&&i%2===0)continue
    const time=age-approachDuration*i*step/vaultReach
    if(time<0)break
    const life=mix(layer.lifeRange,(i*.618034)%1)
    if(time>=life)continue
    const f=time/life
    const tile=Math.floor(curveValue(layer.frames,f)*layer.tiles[0]*layer.tiles[1])
    emit(i*step,tile,particleFrame(layer,f*layer.life),mix(layer.angle,(i*.381966)%1))
  }
}

export async function vaultParticles(parent,data,loader){
  const {smoke,daoguang:arc,BAOQI:dust,'Particle System':flash}=data.particles
  const [fog,slash,cloud,glint,execute]=await Promise.all([
    ...[smoke,arc,dust,flash].map(layer=>loader.loadAsync('assets/'+layer.file)),
    parent.isScene?vaultFinish(parent,data.particles.execute,loader):null
  ])
  const trail=particleBatch(parent,'Furious Advance smoke',fog)
  const blade=particleBatch(parent,'Furious Advance arc',slash,{additive:true,capacity:2})
  const burst=particleBatch(parent,'Furious Advance dust',cloud,{additive:true})
  const glow=particleBatch(parent,'Furious Advance flash',glint,{additive:true,depthTest:false,capacity:2})
  const preview=!parent.isScene
  const facing=new T.Quaternion(),q=new T.Quaternion(),rotation=new T.Quaternion()
  const p=new T.Vector3(),pivot=new T.Vector3()
  const mount=new T.Quaternion().fromArray(data.particles.mount)
  const offset=new T.Vector3(...arc.offset).applyQuaternion(mount)
  const plane=mount.multiply(new T.Quaternion().fromArray(arc.rotation))
  const direction=new T.Vector3(0,0,1).applyQuaternion(new T.Quaternion().fromArray(dust.rotation))
  const projected=new T.Vector3(),inverse=new T.Quaternion()
  const edge=new T.Vector3().fromArray(data.vault.position,3).sub(new T.Vector3().fromArray(data.vault.position))
  const arcSize=arc.size[0]*edge.length(),arcAngle=Math.atan2(edge.y,edge.x)
  function billboard(camera){
    if(!camera)return facing.identity()
    if(preview)return parent.getWorldQuaternion(facing).invert().multiply(camera.quaternion)
    return facing.copy(camera.quaternion)
  }
  function smokeTrail(age,from,end,camera,reduced){
    const dx=end.x-from.x,dz=end.y-from.y,len=Math.hypot(dx,dz)
    if(!len)return
    const face=billboard(camera),size=smoke.size[0]*(preview?.65:1)
    trailSamples(smoke,age,len,reduced,(distance,tile,frame,angle)=>{
      const t=distance/len
      p.set(from.x+t*dx,smoke.offset[1],from.y+t*dz)
      if(preview)p.z*=.48
      trail.add(p,face,size,size,reduced?0:angle,frame.rgb,frame.alpha,tile,...smoke.tiles)
    })
  }
  function impact(age,x,y,z,yaw,scale,camera,reduced){
    const clock=age/doubleDuration*(doubleSkin.atk.length-1)/doubleSkin.rate
    const a=clock-arc.delay,b=clock-flash.delay
    const frame=particleFrame(arc,a),light=particleFrame(flash,b)
    if(!frame&&!light&&(reduced||clock<dust.delay))return
    rotation.setFromAxisAngle(up,yaw)
    pivot.copy(offset).multiplyScalar(scale).applyQuaternion(rotation)
    pivot.x+=x;pivot.y+=y;pivot.z+=z
    q.multiplyQuaternions(rotation,plane)
    if(frame&&!reduced){
      // Follow the U edge of Plane_a_0002, which runs down local Y.
      blade.add(pivot,q,arcSize*scale,arcSize*scale,arcAngle-particleAngle(arc,a),frame.rgb,frame.alpha)
    }
    if(light){
      p.fromArray(flash.offset).multiplyScalar(scale).applyQuaternion(q).add(pivot)
      const width=light.width*flash.size[0]*scale
      // All three stationary flashes occupy the same horizontal quad.
      glow.add(p,horizontal,width,width*flash.sizeY/flash.size[0],0,light.rgb,light.alpha*(reduced?.4:flash.count))
    }
    if(reduced)return
    const face=billboard(camera)
    projected.copy(direction).applyQuaternion(q).applyQuaternion(inverse.copy(face).invert())
    const angle=Math.atan2(projected.y,projected.x)
    for(let i=0;i<dust.count;i++){
      const f=(i+.5)/dust.count
      const life=mix(dust.lifeRange,(.23+i*.618034)%1)
      const mote=particleFrame(dust,(clock-dust.delay)*dust.life/life)
      if(!mote)continue
      p.fromArray(dust.offset)
      p.y+=(f-.5)*dust.box[1]
      p.z+=((.31+i*.618034)%1-.5)*dust.box[2]
      p.addScaledVector(direction,dust.speed*(clock-dust.delay))
      p.multiplyScalar(scale).applyQuaternion(q).add(pivot)
      p.y=Math.max(.08,p.y)
      const size=mote.width*mix(dust.size,(.63+i*.381966)%1)*scale
      // The APK uses stretched billboards. Keep the signed U direction
      // and project the emitter's velocity onto the current camera plane.
      const length=size*dust.stretch+dust.speed*dust.velocity*scale
      burst.add(p,face,length,size,angle,mote.rgb,mote.alpha)
    }
  }
  const duration=vaultPreviewDuration(1)
  const from={x:0,y:-vaultReach}
  return {smokeTrail,impact,execute:execute?.draw,
    preview(t,remaining,body,camera,reduced){
      const time=(remaining?t:duration+t)-approachDelay
      if(time>=0)smokeTrail(time,from,{x:0,y:from.y+Math.min(time,approachDuration)/approachDuration*vaultReach},camera,reduced)
      if(!remaining&&body.visible){
        const {x,y,z}=body.position
        impact(t,x,y,z,0,body.scale.x,camera,reduced)
      }
    },
    finish(){trail.finish();blade.finish();burst.finish();glow.finish();execute?.finish()}
  }
}
