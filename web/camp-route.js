import {open,clearLine} from './nav.js'
import {planStops,travelSeconds} from './map-route.js'

// Leave room for the monster to spawn. A temporary attack buff may
// expire on the walk, so use the hero's normal reach for the approach.
export function campWalkRange(u){
  return Math.min(3.5,Math.min(u.range,u.hero.range)-.2)
}

// Approach the same side as a practice drill. Only public spawn data
// enters the route, even if a monster moves or dies outside vision.
export function campWalkPlan(g,c,previous){
  const u=g.player
  if(g.practice||g.winner!==null||!u.hp||u.moonUntil>g.time||!open(u.x,u.y)||
     !g.camps.includes(c)||c.wild?.small)return
  const {spawn,homeFace}=c
  const step=campWalkRange(u)/Math.hypot(homeFace.x,homeFace.y)
  const goal={x:spawn.x+step*homeFace.x,y:spawn.y+step*homeFace.y}
  if(!clearLine(goal,spawn))return
  // Reuse only the geometry while standing still. A fallen tower can
  // open a shortcut, and speed or control timers still change the ETA.
  const live=g.defenses.filter(d=>d.team!==u.team&&d.hp).length
  const last=previous?.stops[0].goal
  let plan=previous
  if(!plan||plan.live!==live||plan.from.x!==u.x||plan.from.y!==u.y||
     last.x!==goal.x||last.y!==goal.y){
    plan=planStops(g,[goal],false,false,true)??planStops(g,[goal],false,false)
  }
  if(!plan)return
  const seconds=Math.ceil(travelSeconds(g,plan,false))
  if(Number.isFinite(seconds))return {...plan,seconds,live,risk:!plan.stops[0].avoid}
}
