import {castPoint} from './nav.js'
import {angelaActions} from './assets/angela-actions.js'

const {barrage,cinders}=angelaActions
const body=p=>({width:p.width/2000,front:(p.offset+p.depth/2)/1000,
  release:p.release/1000,recovery:p.recovery/1000,height:p.height/1000})
const initial=barrage.speed/1000,acceleration=barrage.acceleration/1000
export const fireDistance=t=>t*(initial+.5*acceleration*t)
const velocity=travel=>Math.sqrt(initial*initial+2*acceleration*Math.max(0,travel))
export const fireStep=(travel,dt)=>dt*(velocity(travel)+.5*acceleration*dt)
// Remaining time to the leading edge, also used by bot aiming and evasion.
export function fireContact(shot,distance){
  if(distance<=0)return 0
  const travel=shot?shot.reach-shot.left:0
  return 2*distance/(velocity(travel)+velocity(travel+distance))
}

export const firePath={...body(barrage),forward:barrage.forward/1000,
  offsets:barrage.offsets.map(n=>n/1000),duration:barrage.duration/1000,
  distance:fireDistance(barrage.duration/1000)}
export const cinderPath={...body(cinders),forward:0,distance:cinders.distance/1000,
  speed:cinders.speed/1000,radius:cinders.radius/1000,drift:cinders.drift/1000,
  duration:cinders.duration/1000,interval:cinders.interval/1000}
export const flameRelease=i=>(i?cinderPath:firePath).release

// The cast supplies a target point. A short drag makes the five paths
// cross sooner. A direction alone keeps the original nine-unit focus.
export const maxFocus=9
export function fireFocus(aim,range=maxFocus){
  const distance=aim?.distance??(aim?.fraction!=null?aim.fraction*maxFocus:range)
  return Math.min(maxFocus,Math.max(0,distance))
}
export const fireAngle=(lane,focus)=>Math.atan2(-lane,focus-firePath.forward)

// Spawn offsets use the same map-edge clipping as the cast. Preserve
// the angle of each lane when a wall or the map border shifts its start.
export function fireLanes(start,v,focus){
  const {forward,distance,width,front}=firePath
  const base=castPoint(start,v,forward),side={x:-v.y,y:v.x}
  return firePath.offsets.map(lane=>{
    const origin=castPoint(base,side,lane)
    const angle=fireAngle(lane,focus),c=Math.cos(angle),s=Math.sin(angle)
    return {...origin,lane,v:{x:v.x*c-v.y*s,y:v.y*c+v.x*s},left:distance,reach:distance,width,front}
  })
}

// The vortex moves independently of the target after first contact.
// Older recordings lack an origin and retain their fixed center.
export function cinderPoint(c,t){
  if(!c.origin)return c
  const d=cinderPath.drift*Math.max(0,Math.min(cinderPath.duration,t-c.start))
  return {x:c.origin.x+d*c.v.x,y:c.origin.y+d*c.v.y}
}
