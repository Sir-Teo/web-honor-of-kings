import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {supportField} from './assets/luban-field.js'
import {particleFrame} from './particle-frame.js'
import {airSupport} from './projectiles.js'

export async function supportPools(scene,models,line,glow){
  const loader=new T.TextureLoader()
  const [flame,ring,field]=await Promise.all(['arthur-flame','hammer-impact','luban-field'].map(k=>loader.loadAsync('assets/'+k+'.png')))
  const warning=line.clone()
  warning.wrapT=T.RepeatWrapping
  warning.needsUpdate=true
  const pools={}
  const plane=new T.PlaneGeometry()
  pools.field=effectPool(scene,{name:'fazhen',position:plane.attributes.position.array,
    uv:plane.attributes.uv.array,index:Array.from(plane.index.array)},field,{blending:T.AdditiveBlending})
  for(const [key,map] of Object.entries({scan:line,beacon:ring,blast:flame,plume:flame,warning,fragments:glow,rim:line})){
    pools[key]=effectPool(scene,models[key],map,{blending:T.AdditiveBlending})
  }
  return pools
}

export function supportScan(place,x,z,yaw,r,age,fade,enemy=false,reduced=false){
  // Fit the emitter clock to the scouting window. Its resting diameter
  // is nine Unity units. Keep the collision radius independent of the pulse.
  const layer=enemy?supportField.enemy:supportField.ally
  const t=age*layer.life/airSupport.duration
  const pulse=particleFrame(layer,t)
  if(pulse){
    const angle=layer.angle+(reduced?0:layer.spin*t)
    const field=place('field',x,.105,z,pulse.width*2*r/9,pulse.alpha*layer.alpha,-Math.PI/2,angle)
    field.material.color.setRGB(...pulse.rgb.map(v=>v/255),T.SRGBColorSpace).multiplyScalar(layer.gain)
  }
  if(reduced)return
  // The paired ground strips point along local -X.
  const phase=age%airSupport.interval/airSupport.interval
  const length=r*.84
  const scan=place('scan',x-Math.sin(yaw)*length/2,.14,z-Math.cos(yaw)*length/2,1,.68*fade,-Math.PI/2,yaw+Math.PI/2)
  scan.scale.set(length/.7,r*.33/.48,1)
  place('beacon',x,.17,z,r*(.27+.62*phase),.82*(1-phase)*fade,0,yaw)
}

export function bombWarning(place,x,z,r,f){
  place('warning',x,.12,z,r/.49,.86,-Math.PI/2,f*1.2)
  place('rim',x,.16,z,r*(1-f)/.44,.88,-Math.PI/2,-f*2)
}

export function bombImpact(place,x,z,r,f){
  const opacity=Math.min(1,2*(1-f))
  const radius=r*(.28+.72*Math.sqrt(f))
  place('blast',x,.18,z,radius,.66*opacity,-Math.PI/2,f*1.3)
  const plume=place('plume',x,.22,z,radius*.56/64.59,.85*opacity,-Math.PI/2,-f)
  plume.scale.z=r*(.24+.84*f)/112.08
  place('fragments',x,.27+radius*.23,z,radius/5.3,opacity,-Math.PI/2,f*1.6)
}
