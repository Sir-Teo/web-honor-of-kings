import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'

// Two triangles per ribbon segment. Unity's width and color tracks are
// sampled along its length, independently of the projectile's height.
export function trailStrip(track){
  const strip={name:'tuowei_piaodai (1)',position:[],rgba:[],uv:[],index:[]}
  for(let i=0;i<=16;i++){
    const t=i/16,frame=particleFrame(track,Math.min(t,.99999)*track.life,true)
    const half=frame.width/2
    strip.position.push(-half,t,0,half,t,0)
    strip.uv.push(t,0,t,1)
    for(let side=0;side<2;side++)strip.rgba.push(...frame.rgb.map(n=>n/255),frame.alpha)
    const j=2*i
    if(i)strip.index.push(j-2,j-1,j,j,j-1,j+1)
  }
  return strip
}

export function meteorSpan({fall,trail},age){
  const height=t=>Math.max(0,sample(fall,t)[1]+fall.offset)
  const head=height(age),tail=height(age-trail.life)
  return {head,tail}
}

// World-space flowers stay at the point of emission. Never interpolate
// through a teleport or reconstruct a path while a caster was out of sight.
export function bloomTrail(layer){
  const history=new WeakMap()
  return (hero,age,emit,origin=hero)=>{
    if(age==null){history.delete(hero);return}
    const {x,y}=origin
    let last=history.get(hero)
    if(!last||age<last.age||age-last.age>.25){
      last={x,y,age,next:Math.max(0,Math.ceil((age-layer.delay)*layer.rate)),flowers:[]}
      history.set(hero,last)
    }
    const step=Math.hypot(x-last.x,y-last.y)
    while(last.next<layer.duration*layer.rate){
      const at=layer.delay+last.next/layer.rate
      if(at>age)break
      const t=age>last.age&&step<4?(at-last.age)/(age-last.age):1
      last.flowers.push({x:last.x+t*(x-last.x),y:last.y+t*(y-last.y),at,angle:last.next++*2.4})
    }
    while(last.flowers.length&&age-last.flowers[0].at>=layer.life)last.flowers.shift()
    for(const p of last.flowers)emit(p,age-p.at)
    Object.assign(last,{x,y,age})
  }
}

export function stormLayers(scene,pools,plane,data,maps,stage){
  const {trail,impact,cast,flower}=maps
  const additive={blending:T.AdditiveBlending}
  pools.trail=effectPool(scene,trailStrip(data.trail),trail,additive)
  pools.impact=effectPool(scene,{...plane,name:'dimian_baozhaguang_dimian02'},impact,additive)
  pools.cast=effectPool(scene,{...plane,name:'liuxing_guang'},cast,additive)
  pools.petals=effectPool(scene,{...plane,name:'dishang_guang'},flower,additive)
  function emit(key,layer,age,x,z,scale,gain,angle=0){
    const frame=particleFrame(layer,age-layer.delay)
    if(!frame)return
    const mesh=pools[key].take(frame.alpha*gain)
    mesh.position.set(x,Math.max(.08,layer.height*scale),z)
    mesh.scale.set(frame.width*scale,frame.height*scale,1)
    mesh.rotation.set(stage?-1.22:-Math.PI/2,0,angle)
    mesh.material.color.setRGB(...frame.rgb.map(n=>n/255),T.SRGBColorSpace)
    if(stage&&key==='petals')mesh.material.alphaMap=mesh.material.map
    return mesh
  }

  pools.meteor.strike=(age,x,z,scale,yaw,reduced)=>{
    if(age<0)return
    const {head,tail}=meteorSpan(data,age)
    if(!reduced&&tail>head){
      const streak=pools.trail.take(Math.min(1,tail*.6))
      streak.position.set(x,head*scale,z)
      streak.rotation.y=yaw
      streak.scale.set(scale,(tail-head)*scale,1)
      if(stage)streak.material.alphaMap=trail
    }
    if(head>0&&!reduced){
      const core=pools.meteor.take(.94)
      core.position.set(x,head*scale,z)
      core.scale.setScalar((stage?2.5:1.9)*scale)
      core.rotation.y=yaw
    }
    if(!reduced)emit('impact',data.impact,age,x,z,scale,.46,yaw)
    emit('petals',data.floor,age,x,z,scale,.95,yaw)
  }
  pools.meteor.cast=(age,x,z,scale,yaw,reduced)=>{
    if(reduced)return
    emit('cast',data.cast,age,x,z,scale,.175*data.cast.count,yaw)
    emit('petals',data.opening,age,x+Math.sin(yaw)*data.opening.forward*scale,
      z+Math.cos(yaw)*data.opening.forward*scale,scale,.78,yaw+age*data.opening.spin)
  }
  pools.meteor.bloom=(age,x,z,scale,angle)=>emit('petals',data.bloom,age+data.bloom.delay,x,z,scale,.7,angle)
  pools.meteor.track=data
}
