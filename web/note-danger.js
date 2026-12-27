import {nextNote} from './cai-yan.js'
import {impactTime,tickRate} from './match-clock.js'
import {targetable,enemyDistance} from './targeting.js'
import {bounceLimit,bounceRadius,bounceSpeed,chainLifetime,noteBox,noteSpeed,repeatLimit} from './song-timing.js'
import {dist} from './kits.js'

// A released bounce follows its chosen life, even beyond selection range.
// Only the remaining chain time limits how far it can follow a Flash.
export function lockedNote(g,u,p,point){
  if(!targetable(p.target,impactTime(g.time,0),p.life)||p.target.returning||
    g.concealed(p.target,u.team))return
  const wait=dist(p,p.target===u?point:p.target)/bounceSpeed
  if(g.time+wait<=p.chainEnd+1e-8)return wait
}

// Predict just the next choice. Cache the closest visible competitor so
// each proposed route can be checked without mutating the real visits.
export function noteChoice(g,u,p,stop,wait){
  const from=p.target??stop?.unit
  if(!from||from===u||p.contacts+1>=bounceLimit||p.visits.get(u)>=repeatLimit)return
  wait??=Math.max((stop.n-1)/tickRate,(stop.along-noteBox.front)/noteSpeed)
  const at=impactTime(g.time,stop?stop.n/tickRate:wait)
  if(from.shroud>at||from.invulnerable>at||u.untargetableUntil>at||u.invulnerable>at)return
  const frame={time:at,enemies:(source,r,origin)=>g.units.filter(e=>enemyDistance(source,e,origin,r,at)>=0)}
  const other=nextNote(frame,p,from,e=>e===u||g.concealed(e,u.team))
  const gap=other?dist(from,other):Infinity
  const remaining=p.target?p.chainEnd-g.time-wait:chainLifetime
  const radius=Math.min(bounceRadius,gap,remaining*bounceSpeed)
  if(remaining<=1e-8)return
  return {from,at,wait,radius,n:Math.round((at-g.time)*tickRate),
    tieLost:gap<=radius+1e-8&&g.units.indexOf(other)<g.units.indexOf(u)}
}

export function bounceRisk(g,f,v,travel,limit,pad){
  const {from,at,wait,radius,n,tieLost}=f.choice
  const d=v?Math.min(limit,travel[n]):0
  const gap=Math.hypot(f.point.x-from.x+(v?d*v.x:0),f.point.y-from.y+(v?d*v.y:0))
  if(gap>radius+pad+1e-8||tieLost&&gap>=radius+pad-1e-8)return
  // Unused time in the contact tick carries through into the next leg.
  const distance=f.choice.origin?Math.hypot(f.point.x-f.choice.origin.x+(v?d*v.x:0),
    f.point.y-f.choice.origin.y+(v?d*v.y:0)):gap
  const arrival=impactTime(g.time,wait+distance/(f.choice.speed??bounceSpeed))
  return {f,choice:f.choice,at:at-g.time-wait<=1e-8&&arrival===at?impactTime(at,0):Math.max(at,arrival)}
}
