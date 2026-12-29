import {nextNote} from './cai-yan.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {targetable,enemyDistance} from './targeting.js'
import {bounceLimit,bounceRadius,bounceSpeed,chainLifetime,noteBox,noteSpeed,repeatLimit} from './song-timing.js'
import {bounceSpeed as bladeSpeed} from './kaizer-motion.js'
import {dist} from './kits.js'

// Use any remaining fraction of the selection tick before chasing
// the next pre-walk pose. The live chain and its visits stay untouched.
function chase(g,from,walk,wait,speed,end){
  let {x,y}=from
  const first=Math.floor(wait*tickRate+1e-8)+1
  // Brand can travel past its selection range. Bound speculative
  // steering on a long chase and finish at the last projected point.
  for(let i=first;;i++){
    const at=advanceTime(g.time,i/tickRate)
    const before=Math.max(g.time+wait,advanceTime(g.time,(i-1)/tickRate))
    const budget=speed*(Math.min(at,end)-before)
    if(budget<=0)return
    const target=walk(at)
    if(!target)return
    const dx=target.x-x,dy=target.y-y,d=Math.hypot(dx,dy)
    if(d<=budget+1e-8)return at
    if(at>=end)return
    if(i-first>=5*tickRate)return impactTime(g.time,before-g.time+d/speed)
    x+=dx/d*budget;y+=dy/d*budget
  }
}

// A chain aimed at another body may pick the player next, but that
// possible selection is not a committed hit for a defensive prompt.
export function lockedArrival(g,f,walk){
  if(f.lockWait==null)return
  if(!walk){
    if(f.kind==='note'&&g.time+f.lockWait>f.p.chainEnd+1e-8)return
    return impactTime(g.time,f.lockWait)
  }
  const brand=f.kind==='brand'
  return chase(g,f.p,walk,0,brand?bladeSpeed:bounceSpeed,brand?Infinity:f.p.chainEnd)
}

// A released bounce follows its chosen life, even beyond selection range.
// At a fixed landing we can reject a late arrival immediately. When
// steering we can still run toward a note that would expire at rest.
export function lockedNote(g,u,p,point,deferExpiry=false){
  if(!targetable(p.target,impactTime(g.time,0),p.life)||p.target.returning||
    g.concealed(p.target,u.team))return
  const wait=dist(p,p.target===u?point:p.target)/bounceSpeed
  if(deferExpiry||g.time+wait<=p.chainEnd+1e-8)return wait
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
  // A runner can close the distance after selection. Only a fixed
  // destination is restricted by the remaining travel at this point.
  const range=Math.min(bounceRadius,gap),radius=Math.min(range,remaining*bounceSpeed)
  if(remaining<=1e-8)return
  return {from,at,wait,radius,until:g.time+wait+remaining,range,n:Math.round((at-g.time)*tickRate),
    tieLost:gap<=range+1e-8&&g.units.indexOf(other)<g.units.indexOf(u)}
}

export function bounceRisk(g,f,v,travel,limit,pad,walk){
  const {from,at,wait,radius,n,tieLost}=f.choice
  if(walk){
    const route=walk(at)
    if(!route)return
    const gap=dist(route,from)
    const range=f.choice.range??radius
    if(gap>range+1e-8||tieLost&&gap>=range-1e-8)return
    const arrival=chase(g,f.choice.origin??from,walk,wait,f.choice.speed??bounceSpeed,f.choice.until??Infinity)
    if(arrival!=null)return {f,choice:f.choice,at:arrival,route}
    return
  }
  const d=v?Math.min(limit,travel[n]):0
  const gap=Math.hypot(f.point.x-from.x+(v?d*v.x:0),f.point.y-from.y+(v?d*v.y:0))
  if(gap>radius+pad+1e-8||tieLost&&gap>=radius+pad-1e-8)return
  // Unused time in the contact tick carries through into the next leg.
  const distance=f.choice.origin?Math.hypot(f.point.x-f.choice.origin.x+(v?d*v.x:0),
    f.point.y-f.choice.origin.y+(v?d*v.y:0)):gap
  const arrival=impactTime(g.time,wait+distance/(f.choice.speed??bounceSpeed))
  return {f,choice:f.choice,at:at-g.time-wait<=1e-8&&arrival===at?impactTime(at,0):Math.max(at,arrival)}
}
