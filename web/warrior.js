import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleAngle,particleFrame} from './particle-frame.js'

// Animator A switches its renderers off at frame 44. B holds its final
// sample as the armor moves, independently of later attacks and casts.
export function ringSample(track,time,rate){
  const index=Math.min(time*rate+1e-7,track.frames.length-1)
  const i=Math.floor(index),row=track.frames[i]
  if(!row)return
  const next=track.frames[i+1]
  return next?row.map((v,j)=>v+(next[j]-v)*(index-i)):row
}

function repeat(image){
  const map=image.clone()
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

function scroll(map,row,start,velocity,i,time){
  map.repeat.set(row[start],row[start+1])
  map.offset.set(row[start+2]+velocity[i]*time,row[start+3]+velocity[i+1]*time)
}

function lowRing(layer,t){
  const frame=particleFrame(layer,t-layer.delay)
  if(!frame)return
  const tint=frame.rgb.map((v,i)=>v/255*layer.tint[i])
  return [frame.width,frame.height,frame.width,...tint,frame.alpha,...layer.uv]
}

export function warriorEffects(scene,parts,surface,noise,trail,low){
  const animation=parts.warrior
  const rings=['coil','rise','aura'].map(key=>{
    const mesh=key==='aura'?parts.pulse:parts[key]
    const layer=(low?animation.low:animation)[key]
    return {layer,pool:effectPool(scene,mesh,surface,{blending:T.AdditiveBlending})}
  })
  const wind=!low&&effectPool(scene,parts.wind,trail,{blending:T.AdditiveBlending})
  function place(mesh,layer,p,scale){
    mesh.position.fromArray(layer.position)
    mesh.position.x*=-1
    mesh.position.multiplyScalar(scale)
    if(p){
      mesh.position.x+=p.x
      mesh.position.z+=p.y
    }
    mesh.position.y+=.08
    mesh.quaternion.fromArray(layer.rotation)
    mesh.quaternion.y*=-1
    mesh.quaternion.z*=-1
    mesh.scale.multiplyScalar(scale)
    mesh.scale.x*=-1
    mesh.userData.warrior=true
  }
  function draw(t,p,reduced,scale=1){
    if(!(t>=0&&t<9))return
    for(const {layer,pool} of rings){
      const row=low?lowRing(layer,t):ringSample(layer,t,animation.rate)
      if(!row||row[6]<=0)continue
      const mesh=pool.take(row[6]),mat=mesh.material
      // The material clock belongs to one cast. Sharing texture matrices
      // would shift both rings when two Kaizers cast at different times.
      if(mat.map===surface){
        mat.map=repeat(surface)
        mat.alphaMap=repeat(noise)
      }
      const age=reduced?0:t
      const uv=reduced&&!low?layer.frames.find(Boolean):row
      scroll(mat.map,uv,7,layer.scroll,0,age)
      scroll(mat.alphaMap,uv,11,layer.scroll,2,age)
      mat.color.setRGB(row[3],row[4],row[5]).multiplyScalar(layer.gain)
      mesh.scale.fromArray(row)
      place(mesh,layer,p,scale)
      if(low&&!reduced&&layer.spin)mesh.rotateZ(-particleAngle(layer,t-layer.delay))
    }
    if(low)return
    const layer=animation.wind,age=t-layer.delay
    const frame=!reduced&&particleFrame(layer,age)
    if(!frame)return
    const mesh=wind.take(frame.alpha)
    mesh.scale.setScalar(frame.width)
    place(mesh,layer,p,scale)
    mesh.position.z+=layer.velocity[2]*age*scale
    mesh.rotateZ(-particleAngle(layer,age))
    mesh.material.color.fromArray(frame.rgb).multiplyScalar(1/255)
    if(!p)mesh.material.alphaMap=trail
  }
  function finish(){
    for(const {pool} of rings)pool.finish()
    if(wind)wind.finish()
  }
  return {draw,finish}
}
