import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {judgmentDelay,judgmentRadius,judgmentRelease,judgmentFlight,judgmentRecovery} from './judgment.js'
import {judgmentOrigins} from './assets/shot-origins.js'

// Both tuan emitters face the camera. The impact also drives a separate
// mesh whose second UV axis runs from the outside of the ring inwards.
export async function judgmentLayers(scene,{travel,burst,ring}){
  const loader=new T.TextureLoader()
  const [ball,light]=await Promise.all(['orb','glow'].map(k=>loader.loadAsync('assets/judgment-'+k+'.png')))
  const plane=new T.PlaneGeometry()
  const orb=effectPool(scene,{name:'tuan',position:plane.attributes.position.array,
    uv:plane.attributes.uv.array,index:Array.from(plane.index.array)},ball,{depthTest:false})
  // The substitute gradient is brightest at V=1. Put its bright edge at
  // the hit boundary and keep the full warning visible across terrain.
  light.repeat.y=-1
  light.offset.y=1
  const glow=effectPool(scene,ring,light,{blending:T.AdditiveBlending,depthTest:false})
  // Fit the outer edge to the actual damage radius, including on short hits.
  const radius=judgmentRadius/Math.max(...ring.position)
  const fullWidth=burst.glow.width.at(-1)[1]
  function ground(x,z,scale,width,alpha){
    const mesh=glow.take(alpha)
    mesh.position.set(x,.14,z)
    mesh.rotation.x=scale===1?-Math.PI/2:-1.26
    mesh.scale.setScalar(radius*scale*width)
    return mesh.material.color
  }
  function billboard(x,y,z,rotation,angle,alpha){
    const mesh=orb.take(alpha)
    mesh.renderOrder=1
    mesh.position.set(x,y,z)
    mesh.quaternion.copy(rotation)
    mesh.rotateZ(angle)
    return mesh
  }
  function flight(x,z,age,remaining,rotation,reduced,scale=1,height=travel.height,center){
    if(remaining>0){
      const alpha=reduced?.48:.25+.48*(1-Math.min(1,remaining/judgmentDelay))
      ground(center?.x??x,center?.y??z,scale,1,alpha).set(0xffc14b)
    }
    const m=billboard(x,height,z,rotation,travel.angle,1)
    m.material.color.setScalar(burst.orb.gain)
    if(reduced)m.scale.setScalar(1)
    else m.scale.fromArray(sample(travel,Math.min(age,travel.life)))
    m.scale.multiplyScalar(travel.size*travel.scale*scale)
  }
  function impact(x,z,age,rotation,reduced,scale=1){
    const frame=particleFrame(burst.orb,age)
    if(frame){
      const m=billboard(x,burst.height*Math.sqrt(scale),z,rotation,burst.angle,frame.alpha)
      m.material.color.setRGB(...frame.rgb.map(v=>v/255),T.SRGBColorSpace).multiplyScalar(burst.orb.gain)
      if(reduced)m.scale.setScalar(travel.size)
      else m.scale.set(frame.width,frame.height,1)
      m.scale.multiplyScalar(burst.scale*scale)
    }
    const pulse=particleFrame(burst.glow,age)
    if(pulse){
      const color=ground(x,z,scale,reduced?1:pulse.width/fullWidth,pulse.alpha)
      color.setRGB(...pulse.rgb.map(v=>v/255),T.SRGBColorSpace).multiplyScalar(burst.glow.gain)
    }
  }
  function preview(time,rotation,reduced,legacy){
    // Keep the full-range timing while fitting the path to the stage.
    const age=time-judgmentRelease,duration=judgmentFlight-judgmentRelease,remaining=judgmentRecovery-time
    if(age< -1e-8)return
    const [,,forward,side,height]=judgmentOrigins[legacy?1:0]
    const scale=.56,k=Math.max(0,1-Math.max(0,age)/duration)
    // Devara's two mirrored rigs share an unmirrored parent for effects.
    const z=forward*k/1.25+1.8*(1-k),x=side*k/1.25
    const y=height*k/1.25+travel.height*Math.sqrt(scale)*(1-k)
    if(remaining>0)flight(x,z,age,remaining<=judgmentDelay?remaining:0,rotation,reduced,scale,y)
    else impact(0,z,-remaining,rotation,reduced,scale)
  }
  function finish(){
    orb.finish()
    glow.finish()
  }
  return {flight,impact,preview,finish,height:travel.height}
}
