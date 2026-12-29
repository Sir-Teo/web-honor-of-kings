import {brandNeighbor} from './kaizer.js'
import {bounceSpeed,bounceRange,brandHits,brandSpeed} from './kaizer-motion.js'
import {impactTime,tickRate} from './match-clock.js'
import {targetable,enemyDistance} from './targeting.js'
import {halberdPoint,takeoffTick} from './lu-bu.js'
import {dist} from './kits.js'

// The return to Kaizer heals him and can no longer strike anyone.
// A chosen enemy stays locked beyond the four-unit selection circle.
export function lockedBrand(g,u,p,point){
  const target=p.target
  if(target===p.u||target.returning||!targetable(target,impactTime(g.time,0),p.life)||
     g.concealed(target,u.team))return
  const wait=dist(p,target===u?point:target)/bounceSpeed
  if(impactTime(g.time,wait)>=takeoffTick(target,g.time))return
  return wait
}

// The first box can hit off center. Selection uses the victim's center,
// but the next flight starts where the leading edge made contact.
export function brandChoice(g,u,p,stop,wait){
  const from=p.target??stop?.unit
  if(!from||from===u||p.seen.size+1>=brandHits)return
  let origin=from
  if(stop){
    const d=Math.max(stop.edge,stop.along)-p.box.front
    wait=d/brandSpeed
    origin={x:p.x+p.dx*d,y:p.y+p.dy*d}
  }
  const at=impactTime(g.time,stop?stop.n/tickRate:wait)
  if(from.immune>at||from.shroud>at||from.invulnerable>at||u.untargetableUntil>at||u.invulnerable>at)return
  // Select around the victim's center at contact. Keep the original
  // unit for visit history, visibility checks and equal-distance ties.
  const point=e=>halberdPoint(e,at)
  const frame={time:at,enemies:(source,r,center)=>g.units.filter(e=>{
    const position=point(e)
    return position&&enemyDistance(source,e,center,r,at,position)>=0
  })}
  const other=brandNeighbor(frame,p,from,e=>e===u||g.concealed(e,u.team),point)
  const center=point(from)
  return {from:center,origin,at,wait,speed:bounceSpeed,n:Math.round((at-g.time)*tickRate),
    radius:other?dist(center,point(other)):bounceRange,tieLost:!!other&&g.units.indexOf(other)<g.units.indexOf(u)}
}
