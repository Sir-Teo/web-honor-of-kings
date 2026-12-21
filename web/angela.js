import {beamDuration,beamDelay,beamInterval,beamHits,beamGuard,beamGap} from './beam.js'
import {firePath,cinderPath,fireFocus,fireAngle,fireContact,fireStep,cinderPoint} from './angela-path.js'
export {flameRelease} from './angela-path.js'
import {advanceTime} from './match-clock.js'
import {controlDuration} from './boots.js'
import {shape} from './aim.js'
import {flameOrigins} from './assets/shot-origins.js'
import {fieldLift} from './attack-motion.js'

export const cinderPulses=cinderPath.duration/cinderPath.interval,cinderInterval=cinderPath.interval

// The collision lanes are already spread at release. Draw them leaving
// the book, then merge onto those lanes over the first three map units.
export function flamePoint(p){
  const [,,forward,side,height]=flameOrigins[p.slot][Math.abs(p.lane)]
  const k=Math.max(0,1-(p.reach-p.left)/3)
  const path=p.slot?cinderPath:firePath
  const lateral=side+p.lane
  const depth=forward-path.forward
  return {x:p.x+k*(p.axis.x*depth+p.axis.y*lateral),
    y:p.y+k*(p.axis.y*depth-p.axis.x*lateral),height:path.height+k*(height+fieldLift-path.height)}
}

function along(p,e){
  return (e.x-p.x)*p.v.x+(e.y-p.y)*p.v.y
}

function stepLength(p,dt){
  return Math.min(p.left,p.slot?cinderPath.speed*dt:fireStep(p.reach-p.left,dt))
}

function targets(g,p,step){
  return g.enemies(p.u,Math.hypot(step+p.front,p.width)+1e-8,p).filter(e=>e.kind!=='tower'&&e.kind!=='base'&&
    !p.seen?.has(e)&&along(p,e)>=0&&along(p,e)<=step+p.front+1e-8&&
    Math.abs((e.x-p.x)*p.v.y-(e.y-p.y)*p.v.x)<=p.width+1e-8)
    .sort((a,b)=>along(p,a)-along(p,b))
}

export function flameFrame(g,p,dt,progress,hidden){
  let distance=0
  if(progress){
    const step=stepLength(p,dt)
    const first=targets(g,p,step).find(e=>!hidden?.has(e)&&(p.slot||e.hero))
    distance=first?Math.max(0,along(p,first)-p.front)*progress:stepLength(p,dt*progress)
  }
  const frame={...p,x:p.x+p.v.x*distance,y:p.y+p.v.y*distance,left:p.left-distance}
  const travel=frame.reach-frame.left
  return {...flamePoint(frame),v:p.v,slot:p.slot,lane:p.lane,
    age:p.slot?travel/cinderPath.speed:fireContact(null,travel)}
}

export function flameDamage(u,i){
  const rank=u.ranks[i]-1,magic=u.magic||0
  return [280+56*rank+.3*magic,125+25*rank+.2*magic,150+40*rank+.21*magic][i]
}
export const beamShield=u=>850+450*(u.ranks[2]-1)+.88*(u.magic||0)
export const cinderSlow=u=>.3+.06*(u.ranks[1]-1)
export const burnPerStack=u=>10+(u.level-1)*10/14+.02*(u.magic||0)

export function castAngela(g,u,i,{start,v,aim,range,shift,hit,shield}){
  const power=flameDamage(u,i),t=g.time
  if(i===2){
    const {reach,width}=shape(u.hero,i)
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
  const path=i?cinderPath:firePath
  const shot={u,life:u.life,hit,left:path.distance,reach:path.distance,axis:v,slot:i,power,
    width:path.width,front:path.front,release:t+path.release}
  u.busy=t+path.recovery
  if(i===1){
    g.fireballs.push({...shot,...start,v,lane:0,slow:cinderSlow(u)})
    return
  }
  const focus=fireFocus(aim,range),struck=new Set()
  for(const lane of firePath.offsets){
    const origin=shift(shift(start,v,path.forward),{x:-v.y,y:v.x},lane)
    const angle=fireAngle(lane,focus),c=Math.cos(angle),s=Math.sin(angle)
    g.fireballs.push({...shot,...origin,lane,v:{x:v.x*c-v.y*s,y:v.y*c+v.x*s},struck,seen:new Set()})
  }
}

// Rotate the lanes that have not left the book. Rebuild the lateral
// offsets at the new position even if Angela walked during the windup.
export function turnFlames(g,u,slot){
  const {x,y}=u.face
  for(const p of g.fireballs){
    if(p.u!==u||p.slot!==slot||p.launched||p.life!==u.life)continue
    const cos=p.axis.x*x+p.axis.y*y,sin=p.axis.x*y-p.axis.y*x
    const forward=slot?0:firePath.forward
    p.x=u.x+x*forward-y*p.lane
    p.y=u.y+y*forward+x*p.lane
    p.v={x:p.v.x*cos-p.v.y*sin,y:p.v.x*sin+p.v.y*cos}
    p.axis={x,y}
  }
}

function sweep(g,p,dt){
  // Defeat cancels a pending cast. Released projectiles finish their flight.
  if(!p.launched){
    if(p.life!==p.u.life)return false
    if(g.time+1e-8<p.release)return true
    p.launched=true
  }
  const step=stepLength(p,Math.max(0,Math.min(dt,g.time-p.release)))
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
  const d=first?Math.max(0,along(p,first)-p.front):0
  const origin={x:p.x+p.v.x*d,y:p.y+p.v.y*d}
  g.cinders.push({...origin,origin,u:p.u,v:p.v,hit:p.hit,first,power:p.power,slow:p.slow,
    start:g.time,ticks:0,radius:cinderPath.radius})
}

export function advanceFire(g,dt){
  if(g.fireballs.length)g.fireballs=g.fireballs.filter(p=>sweep(g,p,dt))
  if(!g.cinders.length)return
  g.cinders=g.cinders.filter(c=>{
    while(c.ticks<cinderPulses&&g.time+1e-8>=c.start+c.ticks*cinderInterval){
      // A long step may cross multiple pulses. Sample each at its own center.
      const point=cinderPoint(c,c.start+c.ticks*cinderInterval)
      for(const e of g.enemies(c.u,c.radius,point)){
        const stun=!c.ticks&&e===c.first?1:0
        if(!c.hit(e,1,stun,0,false,c.power)||!e.hp||e.indomitable>g.time)continue
        e.cinderSlow=advanceTime(g.time,1.5*controlDuration(e,g.time))
        e.cinderRate=c.slow
      }
      c.ticks++
    }
    Object.assign(c,cinderPoint(c,g.time))
    return g.time+1e-8<c.start+cinderPath.duration
  })
}
