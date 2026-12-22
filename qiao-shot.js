import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'

// Sample directly from flight age so a replay seek or a dropped frame
// cannot leave a trail from a previous shot. Keep only the newest particles
// the emitter can display at once.
export function shotParticles(layer,age,still,emit){
  const last=still?0:Math.floor(age*layer.rate+1e-8)
  for(let i=last;i>=0&&i>last-layer.count;i--){
    const elapsed=still?0:Math.max(0,age-i/layer.rate)
    const frame=particleFrame(layer,elapsed)
    if(!frame)break
    emit(elapsed,frame,(i*.618034%1)*layer.turn+elapsed*layer.spin)
  }
}

export function attackLayers(scene,pools,plane,track,mask,glow,stage,low){
  const trail=low?track.trailLow:track.trail
  const add={blending:T.AdditiveBlending,forceSinglePass:true}
  const wake=pools.shotWake=effectPool(scene,{...plane,name:'zhongxin01'},mask,add)
  if(!low)pools.shotCore=effectPool(scene,{...plane,name:'zhongxin02'},glow,add)
  // The attached light follows the shot. The world-space spiral samples
  // the last straight segment, clipped to the player's current sight.
  wake.draw=(age,x,y,z,vx,vy,vz,size,opacity,reduced,facing,seen)=>{
    function place(pool,elapsed,frame,angle,gain){
      const px=x-elapsed*vx,pz=z-elapsed*vz
      if(elapsed&&seen&&!seen({x:px,y:pz}))return
      const m=pool.take(frame.alpha*opacity*gain)
      m.position.set(px,y-elapsed*vy,pz)
      if(stage){
        m.quaternion.copy(facing)
        if(pool===wake)m.material.alphaMap=mask
      }else m.rotation.set(-.85,0,0)
      m.rotateZ(angle)
      m.scale.setScalar(frame.width*size)
      m.material.color.setRGB(frame.rgb[0]/255,frame.rgb[1]/255,frame.rgb[2]/255,T.SRGBColorSpace)
    }
    shotParticles(trail,age,reduced,(elapsed,frame,angle)=>place(wake,elapsed,frame,angle,reduced?1:.86))
    if(!low&&!reduced)shotParticles(track.glow,age,false,(_,frame,angle)=>place(pools.shotCore,0,frame,angle,1))
  }
}
