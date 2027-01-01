import * as T from './lib/three.module.min.js'
import {splitEffects as art} from './assets/split-effects.js'
import {effectPool,dissolve,sample} from './effect-pool.js'
import {particleFrame,particleAngle} from './particle-frame.js'
import {shadowElapsed} from './double-motion.js'

// The figure has a flat white albedo. For layers whose detached pixels
// aren't identified yet, reuse Gao's blade textures and a cloud mask.
export async function splitMaps(loader,low){
  const [white,noise,blade,base]=await Promise.all([
    'split-white','rescue-noise','swing-shadow-blade',low?null:'swing-shadow-base'
  ].map(k=>k&&loader.loadAsync('assets/'+k+'.png')))
  return {white,noise,blade,base}
}

export function splitPools(scene,data,low,{white,noise,blade,base,trail,ribbon:streak}){
  const preview=!scene.isScene,root=new T.Object3D()
  const edge={...data.double,rgba:art.edgeColors}
  const wake={...data.dash,name:'Split trail',rgba:art.trailColors}
  const layers=[]
  function emitter(layer,shape,map,additive=false){
    const blending=additive?T.AdditiveBlending:T.NormalBlending
    const pool=effectPool(scene,shape,map,{blending})
    layers.push(pool)
    return (time,reduced,threshold,maskUV,tint)=>{
      const age=time-layer.delay,frame=particleFrame(layer,age)
      if(!frame)return
      const {alpha,width,rgb}=frame
      const opacity=alpha*(reduced?.65:1)*(tint?2*tint[1]:1)
      if(!opacity)return
      // The two coincident trail particles composite with normal blending.
      const m=pool.take(1-(1-opacity)**layer.count)
      const mat=m.material
      if(layer.range){
        if(!mat.alphaMap){
          mat.alphaMap=noise.clone()
          mat.alphaMap.wrapS=mat.alphaMap.wrapT=T.RepeatWrapping
        }
        const [u,v,x,y]=maskUV??layer.uv
        mat.alphaMap.repeat.set(u,v)
        mat.alphaMap.offset.set(x,y)
        dissolve(m,layer,threshold)
      }else if(preview&&additive)mat.alphaMap=map
      mat.color.setRGB(...rgb).multiplyScalar(1/255)
      if(tint){
        mat.color.r*=2*tint[3]
        mat.color.g*=2*tint[4]
        mat.color.b*=2*tint[5]
      }
      const angle=layer.spin&&!reduced?particleAngle(layer,age):layer.angle
      m.position.fromArray(layer.position).applyMatrix4(root.matrix)
      m.quaternion.fromArray(layer.rotation)
      m.scale.fromArray(layer.scale).multiplyScalar(width*root.scale.y)
      if(!preview){
        // Reflect local X, like the matching weapon swings in battle.
        m.quaternion.y*=-1
        m.quaternion.z*=-1
        m.scale.x*=-1
      }
      m.quaternion.premultiply(root.quaternion)
      m.rotateZ(preview?angle:-angle)
    }
  }
  const {cast,chase}=art
  const cut=emitter(cast.edge,edge,blade,true)
  // A separate dissolve mask occupies alphaMap. Use a transparent
  // streak here so the opaque black blade backing stays off the podium.
  const ribbon=!low&&emitter(cast.ribbon,edge,streak,true)
  const arc=!low&&emitter(cast.arc,data.split,base)
  const figure=emitter(chase.figure,art.figure,white)
  const stream=!low&&emitter(chase.trail,wake,trail)
  const strike=low?emitter(chase.low,edge,blade,true):emitter(chase.arc,data.split,base)
  function place(p,yaw,height,scale){
    root.position.set(p.x,height,p.y)
    root.rotation.y=yaw
    if(preview)root.scale.setScalar(scale)
    else root.scale.set(-1,1,1)
    root.updateMatrix()
  }
  function open(age,p,yaw,reduced){
    place(p,yaw,preview?.72:0,.48)
    cut(age,reduced)
    if(low||reduced)return
    const tint=sample(art.start,age)
    ribbon(age,false,tint[2])
    arc(age,false,tint[0],null,tint)
  }
  function shadow(age,contact,p,yaw,reduced){
    const t=shadowElapsed(age,contact)
    if(t<0||t>=.52)return
    place(p,yaw,preview?.08:.5,.72)
    const [body,fade,x,u,v,y]=sample(art.follow,t)
    figure(t,reduced,body)
    if(!low&&!reduced)stream(t,false,fade,[u,v,x,y])
    strike(t,reduced,-.4)
  }
  return {open,shadow,finish(){for(const pool of layers)pool.finish()}}
}
