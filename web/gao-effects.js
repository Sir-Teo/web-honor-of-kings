import {strikeLaunch} from './gao-motion.js'
import {splitSlash} from './double-motion.js'
import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {slingPoint} from './gao.js'
import {inSight,visibleDouble} from './vision.js'
import {loadSwings} from './weapon-swings.js'
import {strikeBlades} from './strike-blades.js'

export async function gaoPools(scene,quality){
  const loader=new T.TextureLoader()
  const low=quality==='eco'
  const [swings,data,dagger,trail,light,pulse,edge,mark,flash]=await Promise.all([
    loadSwings(scene,153,quality,loader).catch(console.warn),
    fetch('assets/gao.json').then(r=>r.json()),
    ...['sling-blade',low?null:'sling-trail','kaizer-trail','thunder-core','gao-strike',low?null:'sling-ring','sling-glow']
      .map(k=>k&&loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools=swings?{swings}:{}
  pools.blades=strikeBlades(scene,data.blades,edge,quality==='eco')
  for(const [name,map] of Object.entries({dagger,trail,swipe:light,split:light,double:light,mark,flash,charge:pulse,dash:light,strike:light})){
    if(!map)continue
    pools[name]=effectPool(scene,data[name],map,{blending:T.AdditiveBlending})
  }
  pools.dagger.motion=data.sling
  return pools
}

// The APK animates local Z roll independently of the flight bearing.
export function slingPose(data,age,reduced){
  const [degrees,length,width]=sample(data.flight,reduced?0:age)
  return {roll:(data.flight.frames[0][0]-degrees)*Math.PI/180,length,width}
}

export function slingBurst(pools,age,reduced,draw){
  const data=pools.dagger.motion
  for(const key of ['flash','mark']){
    if(!pools[key]||reduced&&key==='flash')continue
    const layer=key==='flash'?data.glow:data.ring
    const frame=particleFrame(layer,age-layer.delay)
    if(!frame)continue
    const {width,alpha,rgb}=frame
    // Apply the four cjb channels as an additional tint on the shock ring.
    const [r,g,b,a]=key==='mark'?sample(data.tint,age):[1,1,1,1]
    const m=draw(key,width,Math.min(1,2*alpha*a)*(reduced?.5:1))
    m.material.color.setRGB(2*r*rgb[0]/255,2*g*rgb[1]/255,2*b*rgb[2]/255)
  }
}

export async function gaoEffects(scene,game){
  const pools=await gaoPools(scene,game.settings?.quality)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  function path(start,end,width,opacity){
    const dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy)
    if(length<.01||!inSight(game,start,game.player.team))return
    const dash=place('dash',start,1,-Math.atan2(dy,dx),width*2,opacity)
    dash.scale.x=length/2.18
  }
  return (hidden,visible,displayPoint=u=>u,reduced=false,flight)=>{
    const now=flight.time
    const t=game.time,seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const p of flight.daggers){
      const yaw=-Math.atan2(p.v.y,p.v.x),data=pools.dagger.motion
      const age=Math.max(0,now-(p.release??now)),pose=slingPose(data,age,reduced)
      const grip=slingPoint(p,data.flight.tip*4.5)
      if(pools.trail&&!reduced){
        const stripe=place('trail',grip,grip.height,yaw,1,1)
        stripe.scale.set(pose.length,pose.width,1)
      }
      const blade=place('dagger',grip,grip.height,0,4.5)
      blade.rotation.set(0,yaw-Math.PI/2,pose.roll,'YXZ')
    }
    for(const e of game.units){
      if(!(e.dagger?.until>t)||hidden.has(e)||!visible(e))continue
      if(e.dagger.owner!==game.player&&e!==game.player)continue
      slingBurst(pools,now+3-e.dagger.until,reduced,(key,size,opacity)=>
        place(key,displayPoint(e),.72,0,size,opacity))
    }
    for(const u of game.heroes){
      if(u.hero.id!==153)continue
      if(!reduced&&u.hp&&!hidden.has(u)&&seen(u))pools.swings?.battle(u,t,now,displayPoint(u))
      const d=u.double,p=u.strike
      if(visibleDouble(game,u,game.player.team)&&visible(d)){
        const age=t-d.start,opacity=splitSlash(age)
        if(opacity)place('double',d,1,-Math.atan2(d.v.y,d.v.x)+(age-.08)*2/.31-1,4,opacity)
      }
      if(!p||hidden.has(u)||!visible(u))continue
      if(t<p.launch)place('charge',displayPoint(u),.22,t*5,4,1-(p.launch-t)/strikeLaunch)
      else path(p.origin,displayPoint(u),p.width,1)
    }
    for(const f of game.fx){
      if(!f.gao)continue
      const a=(t-f.start)/f.duration,fade=1-a
      if(a<0||a>=1)continue
      if(f.gao==='strike'){
        if(!seen(f.end))continue
        const age=t-f.start,dx=f.end.x-f.p.x,dy=f.end.y-f.p.y
        if(!reduced)pools.blades.draw(age,f.end.x,f.end.y,Math.atan2(dx,dy),
          inSight(game,f.p,game.player.team)?Math.hypot(dx,dy):0)
        if(age<.25){
          path(f.p,f.end,f.r,1-age*4)
          place('strike',f.end,.85,age*16,f.r/1.87,1-age*4)
        }
      }else if(seen(f.p)){
        if(f.gao==='split')place('split',f.p,1,a*5,f.r/.75,fade)
        else{
          if(pools.swings||reduced)continue
          const dx=f.p.x-f.end.x,dy=f.p.y-f.end.y
          place('swipe',f.end,1,-Math.atan2(dy,dx)+a*2-1,(Math.hypot(dx,dy)+.5)/.64,fade)
        }
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
