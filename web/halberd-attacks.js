import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {attackClock,fieldLift} from './attack-motion.js'

// Integrate each cubic Hermite segment of angular velocity directly. The
// last trail key ends just before 1, so hold its value for the final span.
export function bladeAngle(layer,age){
  const t=Math.min(1,Math.max(0,age/layer.life)),keys=layer.spin
  let angle=layer.angle
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i],span=b[0]-a[0]
    const f=Math.min(1,(t-a[0])/span),p=f*f,q=p*f,r=q*f
    const sum=a[1]*(f-q+r/2)+b[1]*(q-r/2)+span*(a[3]*(p/2-2*q/3+r/4)+b[2]*(r/4-q/3))
    angle+=sum*span*layer.life
    if(t<=b[0])return angle
  }
  const last=keys.at(-1)
  return angle+last[1]*(t-last[0])*layer.life
}

// The third strike has three short particles with velocity limits. Use a
// fixed 30 Hz damping period so a camera cut doesn't restart the streak.
export function thrustDistance(layer,age){
  const ticks=age*30,n=Math.floor(ticks)
  const limit=Math.sign(layer.speed)*layer.limit,excess=layer.speed-limit
  const decay=(1-layer.dampen)**n
  return limit*age+excess*((1-decay)/layer.dampen+(ticks-n)*decay)/30
}

export function swingFrame(u,t,now=t){
  const m=u.swingMotion
  if(!m?.melee||!u.hp||u.stun>t||m.start!==u.attackAt||m.action!==u.action||t>=u.busy)return
  const index=Number(m.action.slice(3))
  if(!(index>=1&&index<=4))return
  const age=(attackClock(u,t,now)-m.start)/(u.busy-m.start)*(index===3?39:43)/30
  if(age<.08||age>=.79)return
  const fade=m.step==null?1:Math.max(0,1-(now-m.step)/.16)
  if(fade)return {index,age,yaw:m.yaw,fade}
}

export async function attackMaps(loader,attacks,quality){
  const refs=new Set()
  for(let i=1;i<=4;i++)for(const layer of attacks[i].layers){
    if(quality==='eco'&&layer.name==='shadow')continue
    for(const {file} of layer.maps)refs.add(file)
  }
  const maps=new Map()
  await Promise.all([...refs].map(async file=>{
    try{maps.set(file,await loader.loadAsync('assets/'+file))}
    catch(error){console.warn(error)}
  }))
  return maps
}

function transform(node,data){
  node.position.fromArray(data.position)
  node.quaternion.fromArray(data.rotation)
  node.scale.fromArray(data.scale)
}

// One mutable set per active Lu Bu. Only the first two swings share maps,
// and they cannot play at the same time on one hero.
export function halberdAttacks(scene,data,maps,copy=false){
  const preview=!scene.isScene
  const root=new T.Group(),arm=new T.Group(),pivot=new T.Group()
  scene.add(root)
  root.add(arm)
  arm.add(pivot)
  const textures=new Map(),pools=new Map(),{attacks}=data
  const trail={...data.swing,rgba:data.trails.rgba}
  function setup(desc){
    if(!desc||!maps.has(desc.file))return
    if(textures.has(desc.file))return textures.get(desc.file)
    let tex=maps.get(desc.file)
    if(copy)tex=tex.clone()
    if(desc.repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
    textures.set(desc.file,tex)
    return tex
  }
  function emitter(layer){
    if(pools.has(layer.name))return pools.get(layer.name)
    const map=setup(layer.maps[0]),mask=setup(layer.maps[1])
    if(!map||layer.maps.length>1&&!mask)return
    const parent=layer.spin?pivot:root
    let geometry
    if(layer.spin)geometry=mask?trail:attacks.edge
    else{
      // A standard Unity billboard, stretched along the emission axis.
      const plane=new T.PlaneGeometry()
      geometry={position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:plane.index}
    }
    const additive=!mask&&layer.name!=='shadow'
    const pool=effectPool(parent,geometry,map,{
      alphaMap:mask||(preview&&additive?map:null),
      blending:additive?T.AdditiveBlending:T.NormalBlending
    })
    pools.set(layer.name,pool)
    return pool
  }
  function draw(index,elapsed,point,yaw=0,fade=1){
    const attack=attacks[index]
    if(!attack||elapsed<.08||elapsed>=.79)return
    root.scale.set(preview?.8:-1,preview?.8:1,preview?.8:1)
    if(!preview){
      root.position.set(point.x,fieldLift,point.y)
      root.rotation.y=yaw
    }
    if(attack.parent){
      transform(arm,attack.parent)
      transform(pivot,attack.pivot)
    }
    for(const layer of attack.layers){
      const age=elapsed-layer.delay
      const frame=particleFrame(layer,age)
      if(!frame)continue
      const pool=emitter(layer)
      if(!pool)continue
      const [r,g,b,alpha]=layer.tint
      const mesh=pool.take(frame.alpha*alpha*fade)
      mesh.name='LuBu_'+layer.name
      mesh.material.color.setRGB(frame.rgb[0]*r,frame.rgb[1]*g,frame.rgb[2]*b).multiplyScalar(layer.gain/255)
      if(layer.spin){
        transform(mesh,layer)
        mesh.scale.multiplyScalar(frame.width)
        mesh.rotateZ(bladeAngle(layer,age))
        for(const desc of layer.maps){
          const map=textures.get(desc.file)
          const [sx,sy,x,y]=desc.motion?sample(desc.motion,elapsed):desc.uv
          map.repeat.set(sx,sy)
          map.offset.set(x,y)
        }
      }else{
        mesh.position.fromArray(layer.position)
        mesh.quaternion.fromArray(layer.rotation)
        mesh.translateZ(thrustDistance(layer,age))
        mesh.rotateX(Math.PI/2)
        mesh.scale.set(frame.width,frame.height,1)
      }
    }
  }
  return {draw,finish(){for(const pool of pools.values())pool.finish()}}
}
