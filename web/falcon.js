import {falconGust} from './assets/falcon-actions.js'
import {advanceTime} from './match-clock.js'
import {travel} from './nav.js'
import {targetable} from './targeting.js'
import {controlDuration} from './boots.js'
import {disable} from './rewards.js'
import {dist} from './kits.js'

// The 5v5 Alert Wind track supplies contact, radius and recovery.
// Keep the observed four-second cycle and estimated shove distance.
const windup=falconGust.contact/1000,period=4,shove=3

export function alertFalcon(u,t){
  // Multi-hit spells do not postpone the next sweep.
  u.nextGust??=advanceTime(t,period)
}

export function protectedFromGust(v,t){
  return v.teleport||v.flight||v.indomitable>t||v.moonUntil>t||v.invulnerable>t
}

function release(g,u,z){
  z.hit=true
  z.index++
  z.last=z.at
  for(const v of g.units){
    if(!v.hero&&v.kind!=='minion'||!targetable(v,g.time)||protectedFromGust(v,g.time))continue
    const d=dist(v,z)
    if(d>z.radius+1e-8)continue
    const direction=d?{x:(v.x-z.x)/d,y:(v.y-z.y)/d}:z.face
    const duration=falconGust.shove/1000*controlDuration(v,g.time)
    disable(g,u,v,z.at+duration)
    ;(u.shoves??=[]).push({v,life:v.life,direction,start:z.at,duration,progress:0})
  }
}

// Keep the impulse independent of the bird's life after the wings land.
// Travel slides along the APK banks without advancing the walking cycle.
export function advanceGust(g){
  const u=g.falcon,t=g.time
  if(!u.shoves)return
  u.shoves=u.shoves.filter(h=>{
    const {v,start,duration}=h
    if(!targetable(v,t,h.life)||protectedFromGust(v,t)||v.stun+1e-8<start+duration)return false
    const f=Math.min(1,Math.max(0,(t-start)/duration))
    const progress=f*(2-f)
    travel(v,h.direction,shove*(progress-h.progress))
    h.progress=progress
    return f<1
  })
  if(!u.shoves.length)u.shoves=null
}

export function falconBusy(g,u){
  const t=g.time
  if(u.stun>t){
    if(u.impact&&!u.impact.hit)u.impact=null
    u.action='Stun'
    u.busy=0
    u.nextGust=null
    return true
  }
  if(u.impact&&!u.impact.hit&&u.impact.at<=t+1e-8)release(g,u,u.impact)
  if(u.busy>t)return true
  if(!u.aggro){
    u.nextGust=null
    return false
  }
  alertFalcon(u,t)
  if(t+windup+1e-8<u.nextGust)return false
  const d=dist(u,u.aggro)
  if(d)u.face={x:(u.aggro.x-u.x)/d,y:(u.aggro.y-u.y)/d}
  u.action='Spell1'
  u.spellAt=advanceTime(u.nextGust,-windup)
  u.busy=advanceTime(u.spellAt,falconGust.lock/1000)
  u.impact={kind:'gust',x:u.x,y:u.y,face:u.face,at:u.nextGust,radius:falconGust.radius/1000,
    index:0,hit:false,clip:falconGust.clip/1000}
  u.nextGust=advanceTime(u.nextGust,period)
  if(u.impact.at<=t+1e-8)release(g,u,u.impact)
  return true
}
