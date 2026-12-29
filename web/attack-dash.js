import {chargePoint} from './arthur.js'
import {staffPoint,staffTravel} from './wukong.js'
import {takeoffTick} from './lu-bu.js'
import {thunderPoint,dashDuration} from './devara-motion.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {targetable} from './targeting.js'
import {open} from './nav.js'

// Reuse the live displacement clocks. A staff swing and a charged
// attack have different travel and damage frames.
export function chargeRoute(d){
  return {to:chargePoint(d,d.end),end:d.end,point:at=>chargePoint(d,at)}
}

export function thunderRoute(d){
  return {to:d.end,end:d.at+dashDuration,point:at=>thunderPoint(d.start,d.end,d.length,at-d.at)}
}

export function attackDashRoute(g,u){
  const d=u.staffDash||u.chargeDash||u.lightningDash
  if(!d)return
  const next=impactTime(g.time,0)
  if(u.stun>next){
    if(u.lightningDash&&!open(u.x,u.y))return {to:d.safe??d.start,end:g.time}
    return
  }
  if(u.lightningDash)return thunderRoute(d)
  const shot=d.shot,target=shot?.v??d.target
  if(shot&&(shot.done||u.life!==shot.sourceLife||g.concealed?.(target,u.team))||
     u.staffDash&&u.life!==d.life||target&&!targetable(target,next,shot?.life??d.targetLife))return
  const route=u.staffDash?{to:d.to,end:d.start+staffTravel,point:at=>staffPoint(d,at)}:chargeRoute(d)
  // Both attacks stop before moving on the tick the target lifts off.
  if(target?.halberd){
    const lift=takeoffTick(target,g.time)
    if(lift<=route.end+1e-8){
      if(lift<=next)return
      route.end=advanceTime(lift,-1/tickRate)
      route.to=route.point(route.end)
    }
  }
  return route
}
