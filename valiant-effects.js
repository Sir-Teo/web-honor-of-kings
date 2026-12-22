import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {fieldLift,meleeMoment} from './attack-motion.js'
import {particleFrame} from './particle-frame.js'
import {strikes} from './assets/strike-origins.js'
import {contactFraction} from './melee.js'

export async function loadValiant(scene,data,quality,loader){
  const burst=quality==='eco'?data.glow:data.ring
  const maps=await Promise.all([data.blade,burst].map(l=>loader.loadAsync('assets/'+l.map+'.png')))
  return valiantEffects(scene,data,burst,...maps)
}

export function valiantEffects(scene,data,burst,bladeMap,burstMap){
  const preview=!scene.isScene
  const plane=new T.PlaneGeometry()
  const quad={position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:plane.index}
  // Keep dark texels from covering the scenery behind a transparent stage.
  const arc=effectPool(scene,data.mesh,bladeMap,{blending:T.AdditiveBlending,alphaMap:preview?bladeMap:null})
  const wash=effectPool(scene,quad,burstMap,{blending:T.AdditiveBlending,alphaMap:preview?burstMap:null})
  const root=new T.Object3D()
  function take(pool,layer,f,fade){
    const [r,g,b,a]=layer.tint
    const mesh=pool.take(Math.min(1,a*layer.gain)*f.alpha*fade)
    mesh.name=layer.map
    mesh.material.color.setRGB(r*f.rgb[0],g*f.rgb[1],b*f.rgb[2]).multiplyScalar(layer.gain/255)
    return mesh
  }
  function draw(t,point,yaw=0,fade=1){
    if(!preview){
      root.position.set(point.x,fieldLift,point.y)
      root.rotation.y=yaw
      root.scale.set(-1.25,1.25,1.25)
      root.updateMatrix()
    }
    const blade=data.blade,age=t-blade.delay
    const edge=particleFrame(blade,age)
    if(edge){
      const m=take(arc,blade,edge,fade)
      m.position.set(0,blade.height,0)
      m.quaternion.fromArray(blade.rotation).normalize()
      m.rotateZ(blade.angle+blade.spin*age)
      m.scale.setScalar(edge.width)
      if(!preview)m.applyMatrix4(root.matrix)
    }
    const dt=t-burst.delay
    const wave=particleFrame(burst,dt)
    if(wave){
      const m=take(wash,burst,wave,fade)
      // The second renderer is a downward-moving stretched billboard.
      // Project the splash onto the ground in both browser renderers.
      m.position.set(0,.08-burst.speed*dt,0)
      m.rotation.set(-Math.PI/2,burst.angle,0,'YXZ')
      m.scale.set(wave.width,Math.abs(burst.lengthScale*wave.width)+burst.velocityScale*burst.speed,1)
      if(!preview)m.applyMatrix4(root.matrix)
    }
  }
  return {
    draw,
    battle(u,t,now,point){
      const m=meleeMoment(u,t,now)
      if(!m||!strikes[166][m.index])return
      const frames=strikes[166][m.index][0]/contactFraction(166,m.index)
      draw(m.progress*frames/30,point,m.yaw,m.fade)
    },
    finish(){arc.finish();wash.finish()}
  }
}
