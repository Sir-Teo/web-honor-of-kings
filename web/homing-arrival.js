import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {homingWait} from './projectiles.js'
import {nimbusPoint} from './wukong.js'
import {steering,steeringPath} from './ground-steering.js'

// One forecast can contain several bolts. Share positions, but never
// cache across draws since a stick reversal can happen between ticks.
// A caller projecting a launch can update a private runner between scans.
export function defenseMotion(g,u,fightAt,runner=u){
  if(!g||g.replay||g.botPlayer||u!==g.player||u.nimbus||!g.input?.move)return false
  const {move,flick}=g.input
  const held=move.x||move.y,dir=held?move:flick
  if(!dir||!steering(g,u,dir))return false
  const walk=steeringPath(g,runner,dir,fightAt)
  // A released flick has one step left. The shot checks that position
  // on the following tick, before the next movement pass.
  return held?walk:at=>walk(Math.min(at,g.time+2/tickRate))
}

// A released bolt follows its target even if its source changes focus or falls.
// Chase the pre-movement pose on each tick. Never advance the live bolt or rider.
export function homingArrival(s,t,u=s.v,flyAt=s.flyAt,walk){
  const ride=u.nimbus&&Number.isFinite(u.recall)
  if(!ride&&!walk||!(s.speed>0)){
    const shot=flyAt===s.flyAt?s:{...s,flyAt}
    return impactTime(t,homingWait(shot,t,u))
  }
  const rider=ride&&{x:u.x,y:u.y},dt=1/tickRate
  let {x,y}=s
  for(let i=1;;i++){
    const at=advanceTime(t,i*dt)
    if(!(flyAt>at+1e-8)){
      const step=s.speed*(flyAt>at-dt?Math.max(0,at-flyAt):dt)
      const p=rider||walk(at)
      const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)
      if(d<=step+(s.hitRadius||0)+1e-8)return at
      x+=dx/d*step
      y+=dy/d*step
    }
    // A blink can leave a shot far across the map. Limit speculative
    // walking to two seconds, then finish toward the last projected pose.
    if(ride?at>=u.recall:i>=2*tickRate){
      const destination=ride?u.spawn:walk(advanceTime(at,dt))
      return impactTime(at,homingWait({x,y,speed:s.speed,flyAt,hitRadius:s.hitRadius},at,destination))
    }
    if(ride)nimbusPoint(u,at,rider)
  }
}
