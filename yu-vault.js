import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleBatch} from './particle-batch.js'
import {particleFrame,curveValue} from './particle-frame.js'
import {vaultContact,vaultPreview} from './yu-timing.js'
import {vaultPoint} from './vault-shot.js'
import {vaultOrigins} from './assets/shot-origins.js'

// All phases are sampled from cast or release time, including detached
// ribbons. Nothing here depends on having drawn the previous frame.
export async function vaultLayers(scene,data,low,loader){
  const stage=!scene.isScene
  const tracks=data.flight
  const pools={},maps={}
  const keys=['arrow','wind','glow',...low?['groundLow','flare']:['ground','column','smoke','ray','flash','trail']]
  await Promise.all(keys.map(async k=>{
    maps[k]=await loader.loadAsync('assets/'+tracks[k].map+'.png')
    maps[k].wrapS=maps[k].wrapT=T.RepeatWrapping
  }))
  const additive={blending:T.AdditiveBlending,forceSinglePass:true}
  const shapes={arrow:'bolt',wind:'vault',ray:'hit',smoke:'landing'}
  for(const key of keys){
    const map=maps[key],layer=tracks[key]
    if(shapes[key]){
      const color=new T.Color().fromArray(layer.tint).multiplyScalar(layer.gain)
      pools[key]=effectPool(scene,data[shapes[key]],map,{...additive,color,alphaMap:stage?map:null})
    }else pools[key]=particleBatch(scene,layer.name,map,{additive:true,capacity:key==='trail'?64:4})
  }
  const center=new T.Vector3(),floor=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
  function sprite(key,age,x,y,z,q,scale){
    const layer=tracks[key],frame=particleFrame(layer,age-layer.delay)
    if(!frame)return
    const {width,height,alpha,rgb}=frame
    for(let i=0;i<3;i++)rgb[i]*=layer.tint[i]*layer.gain
    pools[key].add(center.set(x,y,z),q,width*scale,height*scale*(layer.stretch||1),0,rgb,alpha*layer.tint[3])
  }
  function jump(t,x,z,yaw,camera,reduced,scale=1){
    const wind=tracks.wind,[,lift,offset]=wind.position
    if(t<0||t>=wind.life||reduced)return
    const a=t/wind.life
    const px=x+Math.sin(yaw)*offset*scale,pz=z+Math.cos(yaw)*offset*scale,y=(1.5+lift)*scale
    const [scroll,r,g,b,opacity]=sample(wind.clip,t)
    if(opacity>0){
      const m=pools.wind.take(opacity)
      m.position.set(px,y,pz)
      m.rotation.set(wind.pitch,yaw,0,'YXZ')
      m.scale.set(curveValue(wind.width,a),curveValue(wind.length,a),curveValue(wind.depth,a)).multiplyScalar(scale)
      m.material.color.setRGB(r,g,b).multiplyScalar(wind.gain)
      if(m.material.map===maps.wind){
        m.material.map=maps.wind.clone()
        m.material.map.needsUpdate=true
        if(stage)m.material.alphaMap=m.material.map
      }
      m.material.map.offset.x=scroll
    }
    sprite('glow',t,px,y,pz,camera,scale)
    if(!low)sprite('column',t,px,y,pz,camera,scale)
  }
  function contact(t,x,z,reduced,scale=1){
    const layer=low?tracks.groundLow:tracks.ground
    sprite(low?'groundLow':'ground',t,x,layer.position[1],z,floor,scale)
    if(low||reduced)return
    const smoke=tracks.smoke,frame=particleFrame(smoke,t-smoke.delay)
    if(!frame)return
    const m=pools.smoke.take(frame.alpha)
    m.position.set(x+smoke.position[0]*scale,.09,z)
    m.rotation.set(-Math.PI/2,0,0)
    m.scale.setScalar(frame.width*scale)
    m.material.color.fromArray(frame.rgb).multiplyScalar(smoke.gain/255)
  }
  function impact(age,x,z,camera,reduced,scale=1){
    const key=low?'flare':'flash'
    const height=tracks[key].position[1]*scale
    sprite(key,age,x,height,z,camera,scale)
    if(low||reduced)return
    const layer=tracks.ray
    for(const start of layer.bursts){
      const t=age-start-layer.delay,frame=particleFrame(layer,t)
      if(!frame)continue
      const mesh=pools.ray.take(frame.alpha)
      mesh.position.set(x,height,z)
      mesh.quaternion.copy(camera)
      mesh.rotateZ(layer.angle+layer.spin*t)
      mesh.scale.setScalar(frame.width*scale)
      mesh.material.color.fromArray(frame.rgb).multiplyScalar(layer.gain/255)
    }
  }

  // Interpolate the Unity color and width along the actual travelled
  // segment. The tail can last longer than the shortest point-blank shot.
  const trail=tracks.trail
  const stops=!low&&Array.from({length:17},(_,i)=>{
    const frame=particleFrame(trail,Math.min(.999999,i/16)*trail.life,true)
    const [r,g,b]=frame.rgb.map((v,j)=>v*trail.tint[j]*trail.gain/255)
    return {r,g,b,alpha:frame.alpha*trail.tint[3],half:frame.width/2}
  })
  const normal=new T.Vector3(),axis=new T.Vector3(),probe={},points=[{},{}]
  function ribbon(start,end,elapsed,age,q,scale,seen,arc){
    if(low||age>=trail.life||elapsed<=0||start.height==null)return
    axis.set(start.x-end.x,start.height-end.height,start.z-end.z)
    normal.set(0,0,1).applyQuaternion(q).cross(axis)
    if(normal.lengthSq()<1e-8)return
    normal.normalize()
    const from=Math.max(0,age/trail.life),to=Math.min(1,from+elapsed/trail.life)
    let last,index=0,u=from
    while(true){
      const i=Math.min(15,Math.floor(u*16)),a=stops[i],b=stops[i+1],f=u*16-i
      const k=(u-from)*trail.life/elapsed,p=points[index++%2]
      p.x=end.x+axis.x*k;p.y=end.height+axis.y*k;p.z=end.z+axis.z*k
      // The menu can seek to any time. Recover the same quadratic path
      // along the visible part of a shot, including the detached tail.
      if(arc){
        const lift=2*k*(1-k)*(elapsed/arc.duration)**2/1.25
        p.x-=lift*arc.bend
        p.y+=lift*arc.rise
      }
      if(seen){
        probe.x=p.x;probe.y=p.z
        if(!seen(probe))return false
      }
      p.u=u
      p.half=(a.half+(b.half-a.half)*f)*scale
      p.r=a.r+(b.r-a.r)*f;p.g=a.g+(b.g-a.g)*f;p.b=a.b+(b.b-a.b)*f
      p.alpha=a.alpha+(b.alpha-a.alpha)*f
      if(last)pools.trail.strip(last,p,normal.x,normal.z,normal.y)
      last=p
      if(u>=to)return
      u=Math.min(to,(i+1)/16)
    }
  }
  function path(s,origin,end,time,now,q,seen){
    if(low||origin.height==null)return
    for(let i=(s.vaultTrail?.length||0)-1;i>=0;i--){
      const p=s.vaultTrail[i]
      if(p.time>=time-1e-6)continue
      if(now-time>=trail.life||ribbon(p,end,time-p.time,now-time,q,1,seen)===false)return
      end=p
      time=p.time
    }
    ribbon(origin,end,time-s.release,now-time,q,1,seen)
  }
  function arrow(end,target,t,reduced,scale=1){
    const dx=target.x-end.x,dz=target.z-end.z
    const m=pools.arrow.take(1),layer=tracks.arrow
    m.position.set(end.x,end.height,end.z)
    m.rotation.set(Math.atan2(end.height-target.height,Math.hypot(dx,dz)),Math.atan2(dx,dz),0,'YXZ')
    m.rotateZ(layer.angle+(reduced?0:t*layer.spin))
    m.scale.fromArray(layer.scale).multiplyScalar(scale)
  }
  function flying(s,time,q,reduced,seen){
    const p=vaultPoint(s)
    const end={x:p.x,z:p.y,height:p.height}
    arrow(end,{x:s.v.x,z:s.v.y,height:1.25},time-s.release,reduced)
    if(!reduced)path(s,{x:s.bowX,z:s.bowY,height:s.bowHeight},end,time,time,q,seen)
  }
  function hit(f,time,q,reduced,seen){
    const age=time-f.start
    if(!reduced)path(f,{x:f.end.x,z:f.end.y,height:f.bowHeight},{x:f.p.x,z:f.p.y,height:1.25},
      f.start,time,q,seen)
    impact(age,f.p.x,f.p.y,q,reduced)
  }
  function preview(t,span,q,reduced){
    // Demonstrate the six-bolt tier at full reach. The cast pose stays
    // centered in the viewer, so compress the target distance only.
    const target={x:0,z:2.15*span,height:.8}
    jump(t-vaultContact,0,0,0,q,reduced,.62)
    if(t>=vaultContact)contact(t,0,target.z,reduced,.5)
    const volley=vaultOrigins.at(-1)
    for(let i=0;i<volley.length;i++){
      const b=vaultPreview[i],elapsed=t-b.release
      if(elapsed<0)break
      const {duration}=b,age=elapsed-duration
      const [,,forward,side,height]=volley[i]
      const start={x:-side/1.25,height:height/1.25,z:forward/1.25}
      if(age>=0){
        if(!reduced)ribbon(start,target,duration,age,q,.58,null,b)
        impact(age,0,target.z,q,reduced,.45)
      }else{
        const k=elapsed/duration,curve=2*k*(1-k)/1.25
        const end={x:start.x*(1-k)-curve*b.bend,z:start.z*(1-k)+target.z*k,
          height:start.height*(1-k)+target.height*k+curve*b.rise}
        arrow(end,target,elapsed,reduced,.8)
        if(!reduced)ribbon(start,end,elapsed,0,q,.58,null,b)
      }
    }
  }
  const all=Object.values(pools)
  return {jump,contact,flying,hit,impact,preview,finish(){for(const pool of all)pool.finish()}}
}
