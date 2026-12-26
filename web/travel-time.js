import {nearGround} from './nav.js'
import {approachLength} from './ground-route.js'
import {fountainSpeed,fountainCrossing,onSpeedPlatform} from './fountain.js'
import {swingWalkStart} from './attack-motion.js'

// A committed walk can begin during a stationary channel or windup.
// Use the same movement deadline for player routes and bot responses.
export function walkReadyAt(u){
  return Math.max(u.stun||0,u.moonUntil||0,u.walkFrom||0,u.shotReady||0,
    u.beam||0,u.star?.returnAt||0,swingWalkStart(u)??0)
}

// Earliest match time to reach a stationary marker on foot. A dash can
// briefly leave the mesh, so include the leg back to walkable ground.
// A return channel can change both the origin and the departure time.
export function arrivalAt(g,u,point,reach,origin=u,depart=g.time){
  const from=nearGround(origin.x,origin.y,2)
  if(!from)return Infinity
  const start=Math.max(g.time,depart,walkReadyAt(u))
  if(Math.hypot(origin.x-point.x,origin.y-point.y)<=reach)return start
  const advance=travelClock(g,u,start-g.time,origin)
  let elapsed=advance(from)
  const walk=approachLength(from,point,reach,p=>{elapsed=advance(p)})
  return Number.isFinite(walk)?g.time+elapsed:Infinity
}

// Feed waypoints in travel order. Keep one clock across the turns so an
// expiring buff or a spring exit is charged only on the affected legs.
export function travelClock(g,u,delay=0,origin=u){
  const p={x:origin.x,y:origin.y,team:u.team}
  let seconds=delay
  return next=>{
    const dx=next.x-p.x,dy=next.y-p.y
    let left=Math.hypot(dx,dy)
    if(!left||!Number.isFinite(seconds))return seconds
    const v={x:dx/left,y:dy/left}
    // Keep temporary bonuses for their remaining duration only. Split
    // steps at the spring boundary just like Match.walk. Query effects
    // on the real hero, never scout ahead with a simulated hero.
    while(left>1e-7){
      const dt=seconds<12?.125:.5,t=g.time+seconds+dt/2
      const inside=onSpeedPlatform(p)
      const speed=g.walkSpeed(u,v,t,fountainSpeed(u,t,inside))
      if(!(speed>0))return seconds=Infinity
      let step=Math.min(left,dt*speed),spent=step/speed
      const edge=fountainCrossing(p,v,step)
      if(edge!=null){
        const after=g.walkSpeed(u,v,t,fountainSpeed(u,t,!inside))
        if(!(after>0))return seconds=Infinity
        step=Math.min(left,edge+(dt-edge/speed)*after)
        spent=edge/speed+(step-edge)/after
      }
      seconds+=spent
      left-=step
      p.x+=step*v.x
      p.y+=step*v.y
    }
    p.x=next.x
    p.y=next.y
    return seconds
  }
}
