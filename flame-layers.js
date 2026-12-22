import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'

// The ring simulates at double speed. The spiral has a separate start delay.
// Preserve the gameplay radius and duration independently of particle life.
export function cinderLayers(tier,age,reduced,draw){
  if(age<0||age>=3)return
  for(const [key,layer] of Object.entries(tier.cinders)){
    if(key==='burst'&&reduced)continue
    if(age+1e-8<layer.delay)continue
    const local=Math.max(0,age-layer.delay)*layer.rate
    const frame=particleFrame(layer,local)
    if(!frame)continue
    const turn=reduced?0:-(layer.spin||0)*local
    const [x,y,z]=layer.scale
    draw(key,frame,layer.lift,turn,x*frame.width,y*frame.width,z*frame.width)
  }
}

// Both graphics tiers begin 100 ms after the shield becomes effective.
// The low tier has a second, rotating cap on the back of the sphere.
export function drawBeamGuard(pools,tracks,x,z,age,yaw,scale,reduced,fade=1){
  for(const [key,layer] of Object.entries(tracks)){
    const local=(age-layer.delay)*layer.rate
    const frame=particleFrame(layer,local)
    if(!frame)continue
    const mesh=pools[key].take(frame.alpha*fade)
    const [dx,dy,dz]=layer.offset,c=Math.cos(yaw),s=Math.sin(yaw)
    mesh.position.set(x+(dx*c+dz*s)*scale,dy*scale,z+(dz*c-dx*s)*scale)
    mesh.quaternion.fromArray(layer.rotation)
    mesh.rotateOnWorldAxis(up,yaw)
    if(layer.spin&&!reduced)mesh.rotateZ(-local*layer.spin)
    mesh.scale.fromArray(layer.scale).multiplyScalar(frame.width*scale)
    mesh.material.color.setRGB(...frame.rgb.map(n=>n/255))
  }
}
const up=new T.Vector3(0,1,0)

export function flameLayers(scene,pools,data,low,maps){
  const tier=low?data.tracks.eco:data.tracks.standard
  const add={blending:T.AdditiveBlending}
  const guardTier=low?data.guard.eco:data.guard.standard
  pools.shell=effectPool(scene,data.shield,maps['blazing-shield'],add)
  if(low)pools.rim=effectPool(scene,data.shieldRim,maps['blazing-shield'],add)
  function guard(...args){drawBeamGuard(pools,guardTier,...args)}
  const plane=new T.PlaneGeometry()
  const sprite={position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:Array.from(plane.index.array)}
  function layer(key,name,map,style=add){
    pools[key]=effectPool(scene,{...sprite,name},map,style)
  }
  layer('orb','huoqiu_fly_01',maps.cinder,{})
  layer('burst','baolie_van_01',maps['contact-bolt'])
  if(!low){
    layer('halo','Glow_CPyc_fsw_011',maps['barrage-halo'])
    layer('floor','di (2)',maps['level-glow_shan'])
    pools.ring=effectPool(scene,data.ring,maps['cinders-flame'],{alphaMap:maps['cinders-mask']})
  }
  pools.center=effectPool(scene,{...data.ball,name:'MeiLin vortex core'},maps.cinder,{})
  pools.funnels=effectPool(scene,data.vortex,maps['cinders-spiral'],add)

  const inverse=new T.Quaternion(),motion=new T.Vector3()
  function orb(x,y,z,age,size,facing,reduced,direction){
    const track=age<.065?tier.cast:tier.fly
    for(const [key,layer] of Object.entries(track)){
      const frame=particleFrame(layer,age)
      if(!frame)continue
      const m=pools[key].take(Math.min(1,frame.alpha*layer.tint[3]))
      m.position.set(x,y,z)
      m.quaternion.copy(facing)
      if(key==='orb'){
        if(!reduced)m.rotateZ(age*9)
        m.scale.setScalar(frame.width*(low?1/.85:1/.4)*size)
      }else{
        const w=frame.width*1.65*size
        const length=reduced?0:Math.min(w*.75,age*size*12)
        motion.set(direction.x,0,direction.y).applyQuaternion(inverse.copy(facing).invert())
        m.rotateZ(Math.atan2(motion.y,motion.x))
        m.translateX(-length*.5)
        m.scale.set(w+length,w,1)
      }
      m.material.color.setRGB(...frame.rgb.map((v,i)=>v*layer.tint[i]/255),T.SRGBColorSpace)
      if(key==='halo')m.material.alphaMap=m.material.map
    }
  }

  function vortex(x,z,age,size,reduced){
    cinderLayers(tier,age,reduced,(key,frame,lift,turn,sx,sy,sz)=>{
      const mesh=pools[key].take(frame.alpha)
      mesh.position.set(x,lift*size,z)
      mesh.rotation.set(-Math.PI/2,turn,0,'YXZ')
      mesh.scale.set(sx*size,sy*size,sz*size)
      if(key==='center')return
      mesh.material.color.setRGB(...frame.rgb.map(v=>v/255),T.SRGBColorSpace)
      if(key==='ring'){
        // Each vortex has its own clock, including opposing Angela casts.
        if(mesh.material.map===maps['cinders-flame']){
          mesh.material.map=mesh.material.map.clone()
          mesh.material.alphaMap=mesh.material.alphaMap.clone()
          mesh.material.map.wrapS=mesh.material.map.wrapT=T.RepeatWrapping
          mesh.material.alphaMap.wrapS=mesh.material.alphaMap.wrapT=T.RepeatWrapping
        }
        for(const [i,tex] of [mesh.material.map,mesh.material.alphaMap].entries()){
          const [u,v,a,b,speed]=data.tracks.scroll[i]
          tex.repeat.set(u,v)
          tex.offset.set(reduced?a:a+age*speed,b)
        }
        mesh.material.color.multiplyScalar(3)
      }else if(key==='burst'){
        mesh.material.alphaMap=mesh.material.map
        mesh.material.opacity*=.65
      }
    })
  }
  return {pools,orb,vortex,guard}
}
