import {seal,excaliburContact} from './arthur-timing.js'
import {sealBurn,sealRate,excaliburLanding,tracksExcalibur} from './arthur.js'
import {nimbusBefore} from './wukong.js'
import {whirlOrigin} from './whirl-contacts.js'
import {sealHits} from './excalibur-danger.js'
import {swingThreat} from './melee-threats.js'
import {impactTime,tickRate} from './match-clock.js'
import {enemyDistance} from './targeting.js'
import {projectileStride,strideSamples} from './stride.js'

export function arthurPosition(g,v,n){
  if(v.nimbus)return n>1?nimbusBefore(v,g.time,n):v
  const track=n&&g.settings.leadAim&&projectileStride(g,g.player,v)
  return track?strideSamples(v,track,[{n}])[0]:v
}

// Motion and committed shots resolve before a queued skill. Project the
// earlier impact too, so a mark, shield or defeat survives the handoff.
export function arthurRelease(g,at,hidden){
  const {time:t,player:u}=g,leap=u.excalibur
  const next=impactTime(t,0)
  if(leap&&!(u.stun>next)){
    const land=impactTime(t,leap.start+excaliburContact-t)
    const tracking=!hidden?.has(leap.target)&&tracksExcalibur(g,u,leap.target,next)
    const center=tracking?arthurPosition(g,leap.target,Math.round((land-t)*tickRate)):leap.center
    const origin=excaliburLanding(leap.from,center)
    return {origin,before(v,point,add){
      if(v.invulnerable>land||enemyDistance(u,v,center,seal.radius,land,point)<0)return
      const primary=tracking&&v===leap.target?sealRate(leap.rank)*v.max:0
      sealHits(u,v,leap,land,true,primary,sealBurn(leap.rank),add,origin)
    }}
  }
  const shot=u.chargeDash?.shot
  const origin=at===t?u:whirlOrigin(g,u,at)
  return {origin,before(v,point,add){
    if(shot?.v!==v||u.stun>next)return
    const body=point===v?v:Object.assign(Object.create(v),point)
    swingThreat(g,v,shot,hit=>{if(hit.at<=at)add(hit)},body,u.team)
  }}
}
