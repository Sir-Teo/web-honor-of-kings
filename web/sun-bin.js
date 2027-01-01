import {sunBinActions} from './assets/sun-bin-actions.js'
import {effectRate,effectValue,magicDamage} from './effect-values.js'
import {advanceTime,healingOrder} from './match-clock.js'
import {timeRange,trajectory} from './time-aim.js'
export {timePreview} from './time-aim.js'
import {controlDuration} from './boots.js'
import {disable} from './rewards.js'
import {unitContact,timeBomb,timeLapse,timeFluxRadius} from './projectiles.js'
import {restore} from './kits.js'
import {timeOrigins} from './assets/shot-origins.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'

const {bomb,buff,lapse,passive}=sunBinActions
export const bombHit=(rank,magic)=>magicDamage(bomb.hit,rank,magic)
export const bombDamage=(rank,magic)=>magicDamage(bomb.blast,rank,magic)
export const bombSlow=rank=>effectRate(bomb.slow,rank)
export const lapseRate=effectRate(lapse.slow,0)
export const fluxSpeed=rank=>effectValue(buff.speed,rank)/10
export const fluxRate=rank=>effectRate(buff.recovery,rank)
export const fluxDuration=buff.recovery.duration/1000
export const fluxCovers=(u,a,point=a)=>a.hp>0&&a.team===u.team&&Math.hypot(point.x-u.x,point.y-u.y)<=timeFluxRadius
// Record the rank at cast time. Older recordings always returned 25%.
export const fluxHealing=flux=>(flux.damage??0)*(flux.rate??fluxRate(0))
export const bombDelay=bomb.delay/1000,lapseDelay=lapse.delay/1000
export const fieldDamage=b=>magicDamage(lapse.hit,b.rank,b.magic)
export const fieldBlast=b=>magicDamage(lapse.blast,b.rank,b.magic)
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
  return effectRate(buff.reduction,u.ranks[1]-1)
}

const boostDuration=passive.duration/1000
export const hourglassSpeed=u=>(passive.base+passive.increase*(u.level-1)/passive.levels)/10
export function timeSpeed(u,t){
  const passive=u.hourglass>t?hourglassSpeed(u):0
  return passive+(u.flux?.until>t?u.flux.speed:0)
}

export function castTime(g,u,i,{start,v,hit,color}){
  const rank=u.ranks[i]-1
  if(i===1){
    u.hourglass=advanceTime(g.time,boostDuration)
    g.effect('ring',u,u,color,.4,timeFluxRadius).timeSpell='flux'
    for(const a of g.heroes){
      if(!fluxCovers(u,a))continue
      const flux=a.flux={order:healingOrder(g),damage:0,until:advanceTime(g.time,fluxDuration),speed:fluxSpeed(rank),rate:fluxRate(rank)}
      g.later(a,fluxDuration,()=>{
        if(a.flux!==flux)return
        restore(g,a,fluxHealing(flux),u)
        a.flux=null
      })
    }
    return
  }
  const path=i===2?timeLapse:timeBomb
  const shot=prepareShot(g,{...trajectory(u,start,v,path),
    rank,hit,color,ultimate:i===2,magic:u.magic||0,
    boostAt:advanceTime(g.time,(i===2?lapse:bomb).start/1000)},timeRelease(i))
  // Neither throw has a separate attack recovery after the draw.
  u.busy=shot.release
  g.timeShots.push(shot)
}

// Keep diagonal points on the outer rim inside both field pulses.
export function timeTargets(g,u,center,radius,ultimate){
  return g.enemies(u,ultimate?radius+1e-8:radius,center)
}

export function timeSlow(e,t,ultimate,slow){
  if(!e.hp||!slow||e.indomitable>t)return
  const duration=(ultimate?lapse.slow:bomb.slow).duration/1000*controlDuration(e,t)
  const until=advanceTime(t,duration)
  if(ultimate)e.lapseSlow=until
  else{
    e.timeSlow=until
    e.timeRate=slow
  }
  return until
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
      // The throw grants Hourglass when its pose starts. Earlier
      // interruption cancels the grant. A later one leaves it running.
      if(b.boostAt!=null&&g.time+1e-8>=b.boostAt){
        b.u.hourglass=advanceTime(b.boostAt,boostDuration)
        b.boostAt=null
      }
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
