import {soulSpeed,soulFront,heartSpeed,heartFront,heartLifetime} from './daji-timing.js'
import {dist} from './kits.js'

export const heartTravel=(i,d)=>Math.max(0,d-heartFront(i))/heartSpeed(i)

// Only trace hearts that have already chosen this life. An unreleased
// wave starts at the caster, including any change of origin during draw.
export function dajiContact(t,p,h){
  const origin=p.drawing?p.u:p,delay=p.drawing?Math.max(0,p.release-t):0
  if(p.target){
    if(p.target!==h||p.life!==h.life)return
    const wait=delay+heartTravel(p.i,dist(h,origin))
    if(t+wait<=p.start+heartLifetime(p.i)+1e-8)return wait
  }else if(!p.struck.has(h)){
    const x=h.x-origin.x,y=h.y-origin.y,d=x*p.dx+y*p.dy
    if(d>=-soulFront-1e-8&&d<=p.left+soulFront+1e-8&&Math.abs(x*p.dy-y*p.dx)<=p.width+1e-8)
      return delay+Math.max(0,d-soulFront)/soulSpeed
  }
}
