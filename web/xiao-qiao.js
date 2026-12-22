import {markLaunch} from './control.js'
import {shape} from './aim.js'
import {fanOrigin} from './assets/shot-origins.js'
import {launchPoint} from './global-shot.js'
import {advanceTime,tickRate} from './match-clock.js'
import {fanRelease,fanSpeed,fanFront,fanHeight,windWarning,windRelease,windHit,windActive,windEnd,qiaoRecovery,
  stormRelease,stormDuration,stormInterval,stormLimit,meteorHit} from './qiao-timing.js'

export {fanRelease,fanSpeed}
export const breezeSpeed=1.25

export function qiaoDamage(u,i){
  const rank=u.ranks[i]-1,magic=u.magic||0
  return [585+50*rank+.8*magic,300+40*rank+.5*magic,400+100*rank+magic][i]
}

export function stormTargets(g,u,hits){
  const pool=g.enemies(u,shape(u.hero,2).reach).filter(e=>
    e.kind!=='tower'&&e.kind!=='base'&&!(e.invulnerable>g.time)&&
    !g.concealed(e,u.team)&&(hits?.get(e)||0)<stormLimit)
  const heroes=pool.filter(e=>e.hero)
  return heroes.length?heroes:pool
}

export function castQiao(g,u,i,{v,range,shift,hit}){
  const spec=shape(u.hero,i),power=qiaoDamage(u,i)
  u.busy=g.time+qiaoRecovery[i]
  if(!i){
    u.fan={release:g.time+fanRelease,dx:v.x,dy:v.y,left:spec.reach,width:spec.width,
      seen:new Set(),hits:0,hit,power}
    return
  }
  if(i===1){
    const center=shift(u,v,range)
    const seen=new Set(),start=g.time,life=u.life
    let wind,warning
    g.later(u,windWarning,()=>{
      wind=g.effect('whirlwind',center,center,'#ffadeb',windHit-windWarning,spec.width)
      wind.start=start+windWarning
      wind.team=u.team
      warning=g.warn(u,center,spec.width,start+windHit-g.time)
    })
    // S2B2 is the advance warning. Once S2B1 launches, its ground
    // field and all contact checks are independent of the caster.
    g.later(null,windRelease,()=>{
      if(wind&&u.life!==life){
        wind.duration=0
        warning.at=g.time
        wind=null
      }
    })
    // Check new arrivals through the active interval, once per target.
    for(let n=0;n/tickRate<windActive;n++)g.later(null,windHit+n/tickRate,()=>{
      if(!wind||u.retired)return
      if(!n){
        wind.active=true
        // The flower's lifetime starts before contact, independently of
        // the knock-up and the brief window for hitting new arrivals.
        wind.start=start+windHit
        wind.duration=windEnd-windHit
      }
      for(const e of g.enemies(u,spec.width,center)){
        if(seen.has(e))continue
        seen.add(e)
        if(!hit(e,1,1.5,0,false,power)||!e.hp||e.indomitable>g.time)continue
        markLaunch(e,g.time,1.5)
      }
    })
    return
  }
  const hits=new Map(),end=advanceTime(g.time+stormRelease,stormDuration)
  g.later(u,stormRelease,()=>{u.breeze=u.meteorUntil=end})
  for(let t=0;t<stormDuration;t+=stormInterval)g.later(u,stormRelease+t,()=>{
    const e=g.sample(stormTargets(g,u,hits))
    if(!e)return
    const life=e.life
    const meteor=g.effect('meteor',e,e,'#ffd5ed',meteorHit)
    meteor.target=e;meteor.life=life
    g.later(u,meteorHit,()=>{
      if(!e.hp||life!==e.life||e.returning)return
      const count=hits.get(e)||0
      // A meteor already in flight still lands, but its flash must not
      // disclose an enemy who just entered brush or went invisible.
      const visible=!g.concealed(e,g.player.team)
      if(hit(e,1,0,0,false,count?power*.5:power)){
        hits.set(e,count+1)
        if(visible)g.effect('ring',e,e,'#ffd5ed',.65,1.5).flower=true
      }
    })
  })
}

function sweep(g,u,f,step){
  const along=e=>(e.x-f.x)*f.dx+(e.y-f.y)*f.dy
  const candidates=g.enemies(u,Math.hypot(step+fanFront,f.width)+1e-8,f).filter(e=>!f.seen.has(e)&&!e.returning)
  for(const e of candidates.sort((a,b)=>along(a)-along(b))){
    if(along(e)<-fanFront-1e-8||along(e)>step+fanFront+1e-8||Math.abs((e.x-f.x)*f.dy-(e.y-f.y)*f.dx)>f.width)continue
    f.seen.add(e)
    if(f.hit(e,1,0,0,false,f.power*Math.max(.5,1-.2*f.hits)))f.hits++
  }
}

// The render clock may cross the turn between simulation ticks. Move a
// copy through both legs, leaving hits and the per-leg target set alone.
function travelFan(f,u,travel,g){
  function step(distance){
    if(g)sweep(g,u,f,distance)
    f.x+=distance*f.dx
    f.y+=distance*f.dy
  }
  if(f.left>0){
    const amount=f.left<=travel+1e-8?f.left:travel
    step(amount)
    travel-=amount;f.left-=amount
    if(f.left>0)return
    if(g)f.seen.clear()
  }
  // Re-aim every frame, including after Flash or an abrupt change in direction.
  const dx=u.x-f.x,dy=u.y-f.y,d=Math.hypot(dx,dy)
  if(d){
    f.dx=dx/d;f.dy=dy/d
    step(Math.min(d,Math.max(0,travel)))
  }
  if(d<=travel+1e-8&&g)u.fan=null
}

export function advanceFan(g,u,dt){
  const f=u.fan
  if(g.time+1e-8<f.release)return
  if(f.x==null){f.x=u.x;f.y=u.y}
  travelFan(f,u,Math.max(0,Math.min(dt,g.time-f.release))*fanSpeed,g)
}

export function fanFrame(f,u,dt,time){
  const p={x:f.x,y:f.y,dx:f.dx,dy:f.dy,left:f.left}
  if(u&&dt>0)travelFan(p,u,dt*fanSpeed)
  const age=Math.max(0,time-f.release)
  const point=launchPoint(p,fanOrigin,fanHeight,age*fanSpeed)
  point.age=age
  point.catch=u&&p.left===0?Math.max(0,1-Math.hypot(p.x-u.x,p.y-u.y)/4):0
  return point
}
