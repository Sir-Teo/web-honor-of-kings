import {capeInterval,capePower,capeRadius} from './blazing-cape.js'
import {impactTime} from './match-clock.js'
import {pulseRoute} from './river-motion.js'
import {inSight} from './vision.js'
import {enemyDistance} from './targeting.js'

// Match the end of the projectile pass. Only committed movement and
// the local player's held input can move an aura in a projection.
export function capeFrames(g,u,until,visit){
  if(!u.hp||u.retired||u.capeAt==null||u.capeAt>until+1e-8||!Number.isFinite(until))return
  const route=pulseRoute(g,u)
  for(let due=u.capeAt;due<=until+1e-8;due+=capeInterval){
    const at=impactTime(g.time,due-g.time)
    if(at>until+1e-8||route.returned(at))break
    const center=route.targetAt(at)
    if(center)visit(at,{x:center.x,y:center.y})
  }
}

// A passive can run alongside a spin, a dash or another active item.
export function capeFrame(g,u,h,horizon=capeInterval){
  if(u.capeAt==null||u.team===h.team||!u.hp||u.retired||u.capeAt>g.time+horizon+1e-8||
     h.teleportGuards||g.practice?.guard.has(h)||g.concealed(u,h.team,undefined,h)||!inSight(g,u,h.team,h))return
  const at=impactTime(g.time,u.capeAt-g.time)
  if(at>g.time+horizon+1e-8||h.invulnerable>at||h.untargetableUntil>at)return
  const route=pulseRoute(g,u)
  if(route.returned(at))return
  const center=route.targetAt(at)
  if(center)return {at,center,radius:capeRadius,power:capePower(u,h),u,cape:true}
}

export function capeContact(g,h,frame,point){
  if(!frame)return false
  const {at,u,center}=frame
  if(!point){
    const route=pulseRoute(g,h)
    if(route.returned(at))return false
    point=route.targetAt(at)
  }
  return !!point&&enemyDistance(u,h,center,capeRadius,at,point)>=0
}
