import {beamDuration,beamDelay,beamInterval,beamHits,beamGuard,beamGap} from './beam.js'
import {fireSpeed,cinderSpeed} from './projectiles.js'
import {controlDuration} from './boots.js'
import {shape} from './aim.js'
import {flameOrigins} from './assets/shot-origins.js'
import {fieldLift} from './attack-motion.js'

// Convert fractional animation frames through tenths for exact release boundaries.
export const flameRelease=(slot,lane=0)=>Math.round(flameOrigins[slot][Math.abs(lane)][0]*10)/300
const speed=slot=>slot?cinderSpeed:fireSpeed
const spacing=.8
export const cinderPulses=6,cinderInterval=.5

// The collision lanes are already spread at release. Draw them leaving
// the book, then merge onto those lanes over the first three map units.
export function flamePoint(p){
  const [,,forward,side,height]=flameOrigins[p.slot][Math.abs(p.lane)]
  const k=Math.max(0,1-(p.reach-p.left)/3)
  const lateral=side+p.lane*spacing
  return {x:p.x+k*(p.axis.x*forward+p.axis.y*lateral),
    y:p.y+k*(p.axis.y*forward-p.axis.x*lateral),height:1.2+k*(height+fieldLift-1.2)}
}

function along(p,e){
  return (e.x-p.x)*p.v.x+(e.y-p.y)*p.v.y
}

function targets(g,p,step){
  return g.enemies(p.u,step+p.width,p).filter(e=>e.kind!=='tower'&&e.kind!=='base'&&
    !p.seen?.has(e)&&along(p,e)>=0&&along(p,e)<=step+1e-8&&
    Math.abs((e.x-p.x)*p.v.y-(e.y-p.y)*p.v.x)<=p.width)
    .sort((a,b)=>along(p,a)-along(p,b))
}

export function flameFrame(g,p,dt,progress,hidden){
  let distance=0
  if(progress){
    const step=Math.min(p.left,speed(p.slot)*dt)
    const first=targets(g,p,step).find(e=>!hidden?.has(e)&&(p.slow||e.hero))
    distance=(first?along(p,first):step)*progress
  }
  const frame={...p,x:p.x+p.v.x*distance,y:p.y+p.v.y*distance,left:p.left-distance}
  return {...flamePoint(frame),v:p.v,slot:p.slot,lane:p.lane,age:(frame.reach-frame.left)/speed(p.slot)}
}

export function flameDamage(u,i){
  const rank=u.ranks[i]-1,magic=u.magic||0
  return [280+56*rank+.3*magic,125+25*rank+.2*magic,150+40*rank+.21*magic][i]
}
export const beamShield=u=>850+450*(u.ranks[2]-1)+.88*(u.magic||0)
export const cinderSlow=u=>.3+.06*(u.ranks[1]-1)
export const burnPerStack=u=>10+(u.level-1)*10/14+.02*(u.magic||0)

export function castAngela(g,u,i,{start,v,aim,range,shift,hit,shield}){
  const {reach,width}=shape(u.hero,i),power=flameDamage(u,i),t=g.time
  if(i===2){
    if(!beamGuard(u,t)||u.indomitable!==u.shieldUntil)u.preBeamImmunity=u.indomitable||0
    u.beam=t+beamDuration;u.beamStart=t;u.busy=u.beam
    shield(beamShield(u),beamDuration)
    u.indomitable=Math.max(u.preBeamImmunity,u.beam)
    for(let j=0;j<beamHits;j++)g.later(u,beamDelay+j*beamInterval,()=>{
      if(u.beam<=g.time||u.beamStart!==t)return
      for(const e of g.enemies(u,reach+width)){
        if(beamGap(u,e,reach,width)<=0)hit(e,1,0,0,false,power)
      }
    })
    return
  }
  const shot={u,life:u.life,hit,left:reach,reach,axis:v,slot:i,power}
  if(i===1){
    g.fireballs.push({...shot,...start,v,width,lane:0,release:t+flameRelease(i),slow:cinderSlow(u)})
    return
  }
  const focus=shift(start,v,aim?9:Math.max(3,range))
  const struck=new Set()
  for(let j=-2;j<=2;j++){
    const origin=shift(start,{x:-v.y,y:v.x},j*spacing)
    const dx=focus.x-origin.x,dy=focus.y-origin.y,d=Math.hypot(dx,dy)
    g.fireballs.push({...shot,...origin,lane:j,release:t+flameRelease(i,j),
      v:d?{x:dx/d,y:dy/d}:v,width:.95,struck,seen:new Set()})
  }
}

// Rotate the lanes that have not left the book. Rebuild the lateral
// offsets at the new position even if Angela walked during the windup.
export function turnFlames(g,u,slot){
  const {x,y}=u.face
  for(const p of g.fireballs){
    if(p.u!==u||p.slot!==slot||p.launched||p.life!==u.life)continue
    const cos=p.axis.x*x+p.axis.y*y,sin=p.axis.x*y-p.axis.y*x
    p.x=u.x-y*p.lane*spacing
    p.y=u.y+x*p.lane*spacing
    p.v={x:p.v.x*cos-p.v.y*sin,y:p.v.x*sin+p.v.y*cos}
    p.axis={x,y}
  }
}

function sweep(g,p,dt){
  // The five balls leave at different times. Defeat cancels the remaining
  // windups, while a released ball and its ground effect finish unaided.
  if(!p.launched){
    if(p.life!==p.u.life)return false
    if(g.time+1e-8<p.release)return true
    p.launched=true
  }
  if(g.time<=p.release)return true
  const step=Math.min(p.left,speed(p.slot)*Math.min(dt,g.time-p.release))
  for(const e of targets(g,p,step)){
    if(p.slow){
      vortex(g,p,e)
      return false
    }
    p.seen.add(e)
    if(p.hit(e,1,0,0,false,p.power*(p.struck.has(e)?.3:1)))p.struck.add(e)
    if(e.hero)return false
  }
  p.x+=step*p.v.x;p.y+=step*p.v.y;p.left-=step
  if(p.left>1e-7)return true
  if(p.slow)vortex(g,p)
  return false
}

function vortex(g,p,first){
  const {x,y}=first||p
  g.cinders.push({...p,x,y,first,start:g.time,ticks:0,radius:3})
}

export function advanceFire(g,dt){
  if(g.fireballs.length)g.fireballs=g.fireballs.filter(p=>sweep(g,p,dt))
  if(!g.cinders.length)return
  g.cinders=g.cinders.filter(c=>{
    while(c.ticks<cinderPulses&&g.time+1e-8>=c.start+c.ticks*cinderInterval){
      for(const e of g.enemies(c.u,c.radius,c)){
        const stun=!c.ticks&&e===c.first?1:0
        if(!c.hit(e,1,stun,0,false,c.power)||!e.hp||e.indomitable>g.time)continue
        e.cinderSlow=g.time+1.5*controlDuration(e,g.time)
        e.cinderRate=c.slow
      }
      c.ticks++
    }
    return g.time<c.start+cinderPulses*cinderInterval
  })
}
