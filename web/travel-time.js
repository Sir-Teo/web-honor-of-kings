import {fountainSpeed,fountainCrossing,onSpeedPlatform} from './fountain.js'

// Feed waypoints in travel order. Keep one clock across the turns so an
// expiring buff or a spring exit is charged only on the affected legs.
export function travelClock(g,u,delay=0){
  const p={x:u.x,y:u.y,team:u.team}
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
