import {fork} from './unit.js'
import {chargeExchange,ramExchange,strikeForecast} from './charge-forecast.js'
import {chargeLanding} from './arthur.js'
import {chargeContact} from './arthur-timing.js'
import {swingInReach} from './melee.js'
import {barrageReady} from './luban.js'
import {contactOrigin,spreadsOnHit} from './counter-contacts.js'
import {dianPoint} from './dian-motion.js'
import {cleaveMotion} from './dian-wei.js'
import {steerBefore} from './ground-danger.js'
import {attackRate} from './attack-speed.js'
import {boltDelay,rangedTiming} from './ranged.js'
import {structure} from './melee-area.js'
import {rangedTimes} from './ranged-preview.js'
import {canVolley} from './hou-yi.js'
import {volleyReady} from './bow-preview.js'
import {basicBlocked} from './strikes.js'
import {piercing} from './attack-contacts.js'
import {attackPositions} from './attack-positions.js'
import {trackedSwing} from './swing-preview.js'
import {pierceAt} from './pierce-preview.js'
import {thunderArrival} from './thunder-preview.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {stridePositions} from './stride.js'
import {flightPositions,nimbusLanding,recallTick} from './wukong.js'
import {inPunchRange,thunderImpact} from './devara.js'

// Tower aggro and reflection both check distance on hit. Walking resumes after
// the last hand release, even when the projectile is still in flight.
export function positionAtHit(g,u,v,at){
  const {time:t,input}=g,id=u.hero.id
  if(g.player!==u||g.botPlayer||g.replay||!(input.move.x||input.move.y)||
     id===112&&barrageReady(u,t))return contactOrigin(g,u,v,at)
  if(id===129&&u.empowered>t){
    const motion=cleaveMotion(u,v,t)
    return at>motion.until?steerBefore(g,u,at,motion.until,motion.end):dianPoint(motion,at)
  }
  if(id===538)return steerBefore(g,u,at)
  if(!rangedTiming[id]&&id!==537)return contactOrigin(g,u,v,at)
  const rate=attackRate(u,t)
  const delay=id===537?thunderImpact(u,v,t,rate,0).delay:
    id===174&&u.nextBolt>t&&!structure(v)?boltDelay:rangedTiming[id].release/(1000*rate)
  return steerBefore(g,u,at,t+delay)
}

// A manual forecast starts between ticks. An idle attack is evaluated
// inside the movement pass, possibly before the defender's current step.
export function defensePath(g,u,lead=g.settings.leadAim,start=g.time){
  const melee=trackedSwing(u,start),manual=(melee||u.hero.id===537||rangedTiming[u.hero.id])&&u===g.player
  const {point,route,punch}=manual?attackPositions(g,u,lead):{point:flightPositions(g,lead&&stridePositions(g,u))}
  // An earlier primary can supply the third stack before the queued
  // attack. Share the ring preview's check without changing the archer.
  const loaded=u.hero.id===169&&u.multi>start&&start>g.time&&!canVolley(u,start)&&volleyReady(g,u,start,point)
  const actor=loaded?Object.assign(fork(u),{chastise:3,chastiseUntil:Infinity}):u
  // A stationary target can put a moving bystander in the line of fire.
  const committed=e=>e.nimbus||manual&&route(e)||e.halberd&&(u.hero.id===537||melee)
  const moving=e=>e.hero&&(committed(e)||lead&&point(e,g.time+2/tickRate)!==e)
  let crossing
  function tracks(v){
    // A moving soldier can win one of the two extra Volley locks.
    if(moving(v)||canVolley(actor,start)||canVolley(u,g.time))return true
    // A soldier walking out of melee reach also cancels the arc.
    // A second troop entering it can change crit order or isolation.
    // A moving soldier can also intercept a chain from a stationary target.
    if(lead&&g.projectileTracks&&(melee||u.reign>start||u.sparks===2&&u.weapons?.has(1135)))return true
    if(u.hero.id!==537&&!melee&&!piercing(u,start)&&!spreadsOnHit(u,start))return false
    return crossing??=g.heroes.some(e=>e.team!==u.team&&e.hp&&!g.concealed(e,u.team)&&moving(e))
  }
  return {point,tracks,clock:g,actor,punch}
}

export function movingContacts(g,u,v,aim,path){
  const forecast=trace(g,u,v,aim,path)
  if(forecast?.point){
    forecast.observedAt=path.clock.time
    if(!(u.charge>g.time)&&v.sweepDash&&v.hero.id===105&&path.clock.player===path.actor)
      forecast.spiritAt=ramForecast(g,u,v,path.clock,aim)
    forecast.clock=path.clock
  }
  return forecast
}

function trace(g,u,v,aim,path){
  const t=g.time,id=u.hero.id,{point,clock}=path
  if(id===166&&u.charge>t){
    // Valiant Charge locks the dash at windup. An escaping target
    // outside normal melee reach also denies the on-hit item effects.
    const at=impactTime(t,chargeContact)
    const landing=chargeLanding(u,aim)??u
    if(v.nimbus&&u.whirls?.length&&u.whirls===clock.player?.whirls){
      // A Whirl visit can knock the rider down before the sword lands.
      const ready={origin:u,landing,windup:t}
      const strike=strikeForecast(clock,v,ready,null,landing,at,point(v,at))
      if(strike.miss||strike.whirlFinish)return {contacts:[],point}
      return {aim,point:(e,time)=>e===v&&time>=at?strike.point:point(e,time)}
    }
    const exchange=chargeExchange(clock,v,{origin:u,landing,windup:t},at)
    const contact=exchange?.targetAt?(e,time)=>e===v?exchange.targetAt(time):point(e,time):point
    if(!swingInReach({reach:u.range},landing,contact(v,at)))return {contacts:[],point:contact}
    return {aim,point:contact,spirit:exchange?.spirit,clock}
  }
  if(piercing(u,t)){
    const lane=pierceAt(g,u,v,t,point,{clock})
    return {contacts:lane.hits,point:lane.point}
  }
  if(rangedTiming[id]){
    // Bound work if a very fast runner outpaces the shot. Outside the
    // prediction window retain the ordinary contact estimate.
    const until=v.nimbus?recallTick(v,clock.time):t+2
    let at=rangedTimes(g,u,v,t,aim,until,point,true)
    // An earlier bolt or icicle can interrupt the ride before the next
    // hand arrives. Trace the rest without the old recall deadline.
    if(v.nimbus&&at.length>1&&!g.practice?.guard.has(v)){
      const first=Math.min(...at.filter(a=>a!=null&&!basicBlocked(u,v,a)))
      if(Number.isFinite(first)){
        const landing=nimbusLanding(clock,v,first)
        const grounded=Object.assign(fork(v),{recall:0,nimbus:null})
        const track=(_,time)=>time<=first?point(v,time):landing
        at=rangedTimes(g,u,grounded,t,aim,t+2,track,true)
      }
    }
    if(id===152&&at.length>1)at=at.filter(a=>a!=null&&!basicBlocked(u,v,a))
    if(!at.length)return {contacts:[],point}
    if(at.every(time=>time!=null))return {contacts:[{target:v,at}],point}
    if(v.nimbus)return {contacts:at[0]!=null?[{target:v,at}]:[],point}
    return
  }
  if(id===537){
    const {melee,delay,direct}=thunderImpact(u,aim,t,attackRate(u,t),0)
    const main=melee||direct?impactTime(t,delay):thunderArrival(g,u,v,t+delay,point)
    if(melee)return {aim,main,clock,point:(e,at)=>at===main&&path.punch?path.punch(e,at):point(e,at)}
    if(!(u.thunderHit>t||direct))
      return {aim,point,contacts:main==null?[]:[{target:v,at:[main]}]}
    return {aim,point,main,clock}
  }
  return {aim,point,clock}
}

// Burst Ram can hit another body before a projectile reaches Lian Po.
function ramForecast(g,u,v,clock,aim){
  const earlier=clock.heroes.indexOf(v)<clock.heroes.indexOf(clock.player)
  // The fist can land before a later Ram earns Spirit on the same tick.
  const early=!earlier&&u.hero.id===537&&inPunchRange(u,aim,g.time)
  return until=>ramExchange(clock,v,early?advanceTime(until,-1/tickRate):until,at=>{
    if(earlier)at-=1/tickRate
    return at<g.time-1e-8?clock.player:positionAtHit(g,u,aim,at)
  })?.spirit
}
