import {travel} from './nav.js'
import {targetable} from './targeting.js'
import {controlDuration} from './boots.js'
import {disable} from './rewards.js'
import {dist} from './kits.js'

// Spell2 on the APK's 5v5 bird spreads both wings on the downstroke.
// Period from regional play footage. Radius, impulse and contact are estimates.
export const gustFrame=35
const windup=gustFrame/30,period=4,radius=5.5,shove=3

export function alertFalcon(u,t){
  // Multi-hit spells do not postpone the next sweep.
  u.nextGust??=t+period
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
    if(d>z.radius)continue
    const direction=d?{x:(v.x-z.x)/d,y:(v.y-z.y)/d}:z.face
    const duration=.3*controlDuration(v,g.time)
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
  u.action='Spell2'
  u.spellAt=u.nextGust-windup
  u.busy=u.spellAt+53/30
  u.impact={kind:'gust',x:u.x,y:u.y,face:u.face,at:u.nextGust,radius,index:0,hit:false}
  u.nextGust+=period
  return true
}
