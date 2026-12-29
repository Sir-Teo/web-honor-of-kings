import {seal,excaliburContact} from './arthur-timing.js'
import {sealBurn,sealRate,excaliburLanding,tracksExcalibur} from './arthur.js'
import {nimbusBefore} from './wukong.js'
import {strikeDash,strikeDashPoint,orderedStrikePoint} from './strike-motion.js'
import {supportDash} from './support-motion.js'
import {whirlOrigin} from './whirl-contacts.js'
import {sealHits} from './excalibur-danger.js'
import {swingThreat} from './melee-threats.js'
import {steerBefore,steeringInput} from './ground-steering.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {enemyDistance} from './targeting.js'
import {projectileStride,strideSamples} from './stride.js'

// Charge acquisition and the committed sword both sample after
// the dash pass, but before any vault step in the movement pass.
export function arthurRoute(g,v){
  if(v.leap||v.sweepDash||v.star?.returnAt>g.time||v.dianMotion)
    return supportDash(g,v,g.player.team,g.player)
}

export function arthurPosition(g,v,n){
  if(v.nimbus)return n>1?nimbusBefore(v,g.time,n):v
  if(n&&strikeDash(v)){
    const at=advanceTime(g.time,n/tickRate),u=g.player,leap=u.excalibur
    // A tracked launch cancels a later hero’s displacement before their
    // movement turn. The queued cast sees that same stopped position.
    if(leap?.target===v&&!(u.stun>impactTime(g.time,0))){
      const land=impactTime(g.time,leap.start+excaliburContact-g.time)
      if(at>=land&&!(v.indomitable>land||v.shroud>land||v.invulnerable>land)&&
         tracksExcalibur(g,u,v,impactTime(g.time,0)))return orderedStrikePoint(g,u,v,land)
    }
    return strikeDashPoint(g,v,at)
  }
  const dash=n&&arthurRoute(g,v)
  if(dash)return dash(advanceTime(g.time,n/tickRate))
  const track=n&&g.settings.leadAim&&projectileStride(g,g.player,v)
  return track?strideSamples(v,track,[{n}])[0]:v
}

// Silence can outlast a hard stop or a dash. The queued skill fires
// before the walk on its release tick, even with walking Lead off.
function resumeWalk(g,at,origin,resume){
  const {player:u}=g
  if(at<=resume||g.replay||g.botPlayer||!steeringInput(g)||u.fearUntil>g.time)return origin
  return steerBefore(g,u,at,resume,origin)
}

export function arthurOrigin(g,at){
  const {time:t,player:u}=g
  if(at<=t)return u
  const point=whirlOrigin(g,u,at)
  return resumeWalk(g,at,point,point===u?t:u.chargeDash?.end??at)
}

// Motion and committed shots resolve before a queued skill. Project the
// earlier impact too, so a mark, shield or defeat survives the handoff.
export function arthurRelease(g,at,hidden){
  const {time:t,player:u}=g,leap=u.excalibur
  const next=impactTime(t,0)
  if(leap&&!(u.stun>next)){
    const land=impactTime(t,leap.start+excaliburContact-t)
    const tracking=!hidden?.has(leap.target)&&tracksExcalibur(g,u,leap.target,next)
    const center=!tracking?leap.center:strikeDash(leap.target)?orderedStrikePoint(g,u,leap.target,land):
      arthurPosition(g,leap.target,Math.round((land-t)*tickRate))
    const landing=excaliburLanding(leap.from,center)
    const origin=resumeWalk(g,at,landing,advanceTime(leap.start,excaliburContact))
    return {origin,before(v,point,add){
      if(strikeDash(v))point=orderedStrikePoint(g,u,v,land)
      if(v.invulnerable>land||enemyDistance(u,v,center,seal.radius,land,point)<0)return
      const primary=tracking&&v===leap.target?sealRate(leap.rank)*v.max:0
      sealHits(u,v,leap,land,true,primary,sealBurn(leap.rank),add,landing)
    }}
  }
  const shot=u.chargeDash?.shot
  const origin=arthurOrigin(g,at)
  return {origin,before(v,point,add){
    if(shot?.v!==v||u.stun>next)return
    const body=point===v?v:Object.assign(Object.create(v),point)
    swingThreat(g,v,shot,hit=>{if(hit.at<=at)add(hit)},body,u.team)
  }}
}
