import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {homingWait} from './projectiles.js'
import {nimbusPoint} from './wukong.js'

// A released bolt follows its target even if its source changes focus or falls.
// Chase the pre-movement pose on each tick, then finish the remaining
// straight flight to the fountain. Never advance the live bolt or rider.
export function homingArrival(s,t,u=s.v,flyAt=s.flyAt){
  if(!u.nimbus||!Number.isFinite(u.recall)||!(s.speed>0)){
    const shot=flyAt===s.flyAt?s:{...s,flyAt}
    return impactTime(t,homingWait(shot,t,u))
  }
  const p={x:u.x,y:u.y},dt=1/tickRate
  let {x,y}=s
  for(let i=1;;i++){
    const at=advanceTime(t,i*dt)
    if(!(flyAt>at+1e-8)){
      const step=s.speed*(flyAt>at-dt?Math.max(0,at-flyAt):dt)
      const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)
      if(d<=step+(s.hitRadius||0)+1e-8)return at
      x+=dx/d*step
      y+=dy/d*step
    }
    if(at>=u.recall)return impactTime(at,homingWait({x,y,speed:s.speed,flyAt,hitRadius:s.hitRadius},at,u.spawn))
    nimbusPoint(u,at,p)
  }
}
