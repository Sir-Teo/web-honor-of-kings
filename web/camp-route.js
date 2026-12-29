import {open,clearLine} from './nav.js'
import {knownCampSeconds,openingRoute} from './jungle.js'
import {awaitingSpawn,routeOrigin} from './respawn.js'
import {planStops,travelSeconds,spawnTiming} from './map-route.js'

// Leave room for the monster to spawn. A temporary attack buff may
// expire on the walk, so use the hero's normal reach for the approach.
export function campWalkRange(u){
  return Math.min(3.5,Math.min(u.range,u.hero.range)-.2)
}

function campEntrance({spawn,homeFace},mate,range){
  if(!mate){
    const step=range/Math.hypot(homeFace.x,homeFace.y)
    return {x:spawn.x+step*homeFace.x,y:spawn.y+step*homeFace.y}
  }
  // Stand the same distance from both spawns, on the side the pack faces.
  // This keeps the cub or piglet in melee reach even with Chase turned off.
  const dx=mate.x-spawn.x,dy=mate.y-spawn.y,d=Math.hypot(dx,dy)
  const side=dx*homeFace.y>dy*homeFace.x?1:-1
  const offset=side*Math.sqrt(range*range-d*d/4)/d
  return {x:spawn.x+dx/2-dy*offset,y:spawn.y+dy/2+dx*offset}
}

// Approach the same side as a practice drill. Only public spawn data
// enters the route, even if a monster moves or dies outside vision.
export function campWalkPlan(g,c,previous){
  const u=g.player
  if(g.practice||g.replay||g.botPlayer||g.winner!==null||!g.camps.includes(c)||c.wild?.small)return
  if(u.hp?u.moonUntil>g.time:!awaitingSpawn(g))return
  const from=routeOrigin(g)
  if(!open(from.x,from.y))return
  const mate=c.wild?.pack[1]?.spawn
  const goal=campEntrance(c,mate,campWalkRange(u))
  if(!clearLine(goal,c.spawn)||mate&&!clearLine(goal,mate))return
  // Reuse only the geometry while standing still. A fallen tower can
  // open a shortcut, and speed or control timers still change the ETA.
  const live=g.defenses.filter(d=>d.team!==u.team&&d.hp).length
  const last=previous?.stops[0].goal
  let plan=previous
  if(!plan||plan.live!==live||plan.from.x!==from.x||plan.from.y!==from.y||
     last.x!==goal.x||last.y!==goal.y){
    plan=planStops(g,[goal],false,false,true)??planStops(g,[goal],false,false)
  }
  if(!plan)return
  const seconds=Math.ceil(travelSeconds(g,plan,false))
  if(!Number.isFinite(seconds))return
  const timing=spawnTiming(seconds,knownCampSeconds(g,c)||null)
  return {...plan,seconds,timing,live,risk:!plan.stops[0].avoid}
}

// Keep opening prompts quiet during a visible encounter, even before
// the first hit. An opponent in fog must never change the guide.
export function openingThreat(g){
  const p=g.player
  return g.heroes.some(h=>h.team!==p.team&&h.hp&&!h.retired&&Math.hypot(h.x-p.x,h.y-p.y)<12&&!g.concealed(h,p.team))
}

// Follow public camp sites, never the bot's list of living monsters.
// The same trail must lead into fog after an unwitnessed enemy clear.
export function nextCamp(g){
  const {openingClear:clear,player:p,time:t,input}=g
  if(!clear||g.practice||g.replay||g.botPlayer||g.winner!=null||g.settings.lastHitHints===false||
    t>=120||t>=clear.at+9||p.life!==clear.life||p.level>=4||
    p.hp<=p.max*.35||input.order||input.lock||input.movePreview||input.camera||input.aiming)return
  if(openingThreat(g))return
  const index=openingRoute.indexOf(clear.buff)
  if(index<0)return
  for(let i=index+1;i<openingRoute.length;i++){
    const c=g.camps.find(m=>m.side===p.team&&m.buff===openingRoute[i])
    if(knownCampSeconds(g,c))continue
    if(Math.hypot(c.spawn.x-p.x,c.spawn.y-p.y)<5)return
    return c
  }
}
