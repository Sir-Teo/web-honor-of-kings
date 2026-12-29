import {advanceTime,healingOrder} from './match-clock.js'
import {timeRange,trajectory} from './time-aim.js'
export {timePreview} from './time-aim.js'
import {controlDuration} from './boots.js'
import {disable} from './rewards.js'
import {unitContact,timeBomb,timeLapse,timeFluxRadius} from './projectiles.js'
import {restore} from './kits.js'
import {timeOrigins} from './assets/shot-origins.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'

export const bombHit=(rank,magic)=>200+40*rank+.2*magic
export const bombDamage=(rank,magic)=>575+115*rank+.6*magic
export const bombSlow=rank=>.15+.03*rank
export const fluxSpeed=rank=>130+26*rank
export const fluxRate=rank=>(25+5*rank)/100
export const fluxCovers=(u,a,point=a)=>a.hp>0&&a.team===u.team&&Math.hypot(point.x-u.x,point.y-u.y)<=timeFluxRadius
// Record the rank at cast time. Older recordings always returned 25%.
export const fluxHealing=flux=>(flux.damage??0)*(flux.rate??fluxRate(0))
export const bombDelay=3,lapseDelay=5
export const fieldDamage=(b)=>500+125*b.rank+.45*b.magic
export const fieldBlast=(b)=>1500+375*b.rank+1.35*b.magic
export const timeRelease=i=>i===1?0:(i===2?timeLapse:timeBomb).release

// Replays save the release point with the flight. Old ones only know the
// ground path, so keep their original constant height.
export function timePoint(s){
  if(!s.origin)return {x:s.x,y:s.y,height:1.2}
  const travel=(s.x-s.origin.x)*s.dx+(s.y-s.origin.y)*s.dy
  const path=s.ultimate?timeLapse:timeBomb
  const point=launchPoint(s,timeOrigins[+s.ultimate],s.spawn==null?1.2:path.height,travel)
  const offset=(s.spawn||0)*Math.min(1,travel/4)
  point.x+=s.dx*offset
  point.y+=s.dy*offset
  return point
}

export function timeReduction(u){
  if(u.hero.id!==118||!u.ranks[1])return 0
  return .075+.015*(u.ranks[1]-1)
}

export const hourglassSpeed=u=>65+65*(u.level-1)/14
export function timeSpeed(u,t){
  const passive=u.hourglass>t?hourglassSpeed(u):0
  return passive+(u.flux?.until>t?u.flux.speed:0)
}

export function castTime(g,u,i,{start,v,hit,color}){
  const rank=u.ranks[i]-1
  u.hourglass=advanceTime(g.time,2)
  if(i===1){
    g.effect('ring',u,u,color,.4,timeFluxRadius).timeSpell='flux'
    for(const a of g.heroes){
      if(!fluxCovers(u,a))continue
      const flux=a.flux={order:healingOrder(g),damage:0,until:u.hourglass,speed:fluxSpeed(rank),rate:fluxRate(rank)}
      g.later(a,2,()=>{
        if(a.flux!==flux)return
        restore(g,a,fluxHealing(flux),u)
        a.flux=null
      })
    }
    return
  }
  const path=i===2?timeLapse:timeBomb
  g.timeShots.push(prepareShot(g,{...trajectory(u,start,v,path),
    rank,hit,color,ultimate:i===2,magic:u.magic||0},timeRelease(i)))
}

// Keep diagonal points on the outer rim inside both field pulses.
export function timeTargets(g,u,center,radius,ultimate){
  return g.enemies(u,ultimate?radius+1e-8:radius,center)
}

export function timeSlow(e,t,ultimate,slow){
  if(!e.hp||!slow||e.indomitable>t)return
  const duration=(ultimate?1:2)*controlDuration(e,t)
  if(ultimate)e.lapseSlow=t+duration
  else{
    e.timeSlow=t+duration
    e.timeRate=slow
  }
  return t+duration
}

function affect(g,b,center,radius,damage,slow=0){
  g.effect('ring',center,center,b.color,.4,radius).timeSpell=b.ultimate?'lapse':'bomb'
  for(const e of timeTargets(g,b.u,center,radius,b.ultimate)){
    if(!b.hit(e,0,0,0,false,damage))continue
    const until=timeSlow(e,g.time,b.ultimate,slow)
    if(b.ultimate&&until){
      disable(g,b.u,e,until,'silence',b.hit)
      if(e.beam>g.time){e.beam=e.busy=e.beamEnd=g.time}
    }
  }
}

export function bombPayload(b,t){
  return {owner:b.u,until:advanceTime(t,bombDelay),radius:timeBomb.blast,color:b.color,
    damage:bombDamage(b.rank,b.magic),slow:bombSlow(b.rank)}
}

function attach(g,b,e){
  if(!b.hit(e,0,0,0,false,bombHit(b.rank,b.magic)))return
  const bomb=e.bomb=bombPayload(b,g.time)
  bomb.explode=()=>{
    if(e.bomb!==bomb)return
    e.bomb=null
    affect(g,b,e,bomb.radius,bomb.damage,bomb.slow)
  }
  g.bombUntil=bomb.until
  if(!e.hp)bomb.explode()
  else g.later(e,bombDelay,bomb.explode)
}

// A flight ends on contact or at the clipped endpoint. Time Bomb can
// miss there, while Time Lapse always leaves a stationary field.
export function advanceTimeFlight(g,b,elapsed){
  const step=Math.min(b.left,elapsed*b.speed)
  const contact=unitContact(g,b,step)?.first
  b.x+=b.dx*step;b.y+=b.dy*step;b.left-=step
  if(!contact&&b.left>1e-8)return
  const center=contact||{x:b.origin.x+b.dx*b.reach,y:b.origin.y+b.dy*b.reach}
  return {contact,center}
}

export function advanceTimeShots(g,dt){
  if(g.timeFields.length)g.timeFields=g.timeFields.filter(f=>{
    if(g.time+1e-8<f.until)return true
    affect(g,f.shot,f,f.radius,fieldBlast(f.shot))
    return false
  })
  if(!g.timeShots.length)return
  g.timeShots=g.timeShots.filter(b=>{
    let elapsed=dt
    if(b.drawing){
      elapsed=releaseShot(g,b,dt)
      if(elapsed===null)return false
      if(b.drawing)return true
      // Displacement during the throw can change the distance to the edge.
      b.origin={x:b.x,y:b.y}
      Object.assign(b,timeRange(b,b.dx,b.dy,b.ultimate?timeLapse:timeBomb))
    }
    const impact=advanceTimeFlight(g,b,elapsed)
    if(!impact)return true
    if(b.ultimate){
      const {x,y}=impact.center
      const radius=timeLapse.blast
      const warning=g.warn(b.u,{x,y},radius,lapseDelay,'timeLapse')
      const field={x,y,shot:b,until:warning.at,radius,warning}
      g.timeFields.push(field)
      affect(g,b,field,radius,fieldDamage(b),1)
    }else if(impact.contact)attach(g,b,impact.contact)
    return false
  })
}
