import {dist} from './kits.js'
import {nearGround} from './nav.js'
import {commonSkills,smiteThreshold} from './common.js'
import {needsRetreat} from './difficulty.js'
import {approachLength} from './ground-route.js'
import {speedToward} from './movement.js'
import {travelClock} from './travel-time.js'
import {targetable} from './targeting.js'
import {smitePriority} from './objective-smite.js'

function available(g,u,call){
  return u.hp&&!u.retreat&&!needsRetreat(u)&&!u.recall&&!u.teleport&&g.portal.channel?.u!==u&&
    !(u.stun>=call.until||u.moonUntil>=call.until)
}

function free(g,u,call){
  if(!available(g,u,call))return false
  const post=g.defenders?.get(u)
  if(post?.life===u.life&&post.order.objective.hp)return false
  if(dist(u,call)>14&&u.heroCombat>g.time-2)return false
  return true
}

// Use the advertised point for a rally, even if an unseen monster has
// wandered from it. Walk to the waiting radius before spawn, otherwise
// stop at attack range. The estimate never relies on a future dash.
function arrival(g,u,call){
  const priority=smitePriority(u,call.until)
  const distance=dist(u,call)
  if(distance>34&&!(priority&&call.objective.boss&&call.spawnAt>g.time))return
  // A dash can cross a wall. Include the distance back to walkable
  // terrain instead of treating a brief off-mesh position as unreachable.
  const from=nearGround(u.x,u.y,2)
  if(!from)return
  const reach=call.spawnAt?2.5:g.attackReach(u)
  const speed=speedToward(g,u,call)
  const start=Math.max(g.time,u.stun||0,u.moonUntil||0,u.walkFrom||0,u.shotReady||0)
  function eta(r){
    if(distance<=r)return start
    const advance=travelClock(g,u,start-g.time)
    let elapsed=advance(from)
    const walk=approachLength(from,call,r,p=>{elapsed=advance(p)})
    return Number.isFinite(walk)?g.time+elapsed:Infinity
  }
  let at=eta(reach)
  if(!call.spawnAt&&priority&&reach<commonSkills.smite.radius)
    at=Math.min(at,Math.max(u.commonReady,eta(commonSkills.smite.radius)))
  // A distant jungler can rotate early for a scheduled river boss.
  // Do not commit a late helper or pull a laner across the map.
  if(distance>34&&at>call.spawnAt)return
  if(!(at<call.until))return
  return {u,distance,cost:at-priority/speed}
}

// Fill vacant slots without re-ranking allies who are already on their
// way. An interrupted responder cannot rejoin on a new life.
export function assignObjective(g,call){
  const choices=[]
  for(const u of g.heroes){
    if(u===g.player||u.team!==g.player.team||call.dispatched.has(u)||!free(g,u,call))continue
    const choice=arrival(g,u,call)
    if(choice)choices.push(choice)
  }
  choices.sort((a,b)=>a.cost-b.cost||a.distance-b.distance)
  for(const {u} of choices){
    if(call.responders.size>=2)break
    call.responders.set(u,u.life)
    call.dispatched.add(u)
  }
  const responders=[...call.responders.keys()]
  call.smite=responders.filter(u=>u.common==='smite')
    .sort((a,b)=>Math.max(g.time,a.commonReady)-Math.max(g.time,b.commonReady))[0]
  const anchor=call.smite||responders[0]
  call.guard=responders.find(u=>u!==anchor)
}

export function updateObjective(g,call){
  let lost=false
  for(const [u,life] of call.responders){
    if(u.life===life&&available(g,u,call))continue
    call.responders.delete(u)
    lost=true
  }
  if(lost)assignObjective(g,call)
}

// Only contest the immediate area. A hero outside the team's vision, an
// untargetable diver or a retreating enemy beyond the pit cannot lure
// the second helper away from the objective.
export function nearbyThreat(g,u,point){
  let threat,nearest=12
  for(const e of g.heroes){
    if(e.team===u.team||!targetable(e,g.time)||dist(e,point)>9)continue
    const d=dist(u,e)
    if(d>nearest||g.concealed(e,u.team)||!g.canPressure(u,e))continue
    nearest=d
    threat=e
  }
  return threat
}

export function guardTarget(g,u,call){
  if(call.guard!==u||dist(u,call)>12)return
  if(!call.spawnAt){
    const b=call.objective
    if(g.concealed(b,u.team)||b.hp<=b.max*.2)return
    const anchor=call.smite||call.responders.keys().next().value
    if(dist(anchor,b)>14)return
    if(call.smite&&anchor.commonReady<=g.time+2&&b.hp<=smiteThreshold(anchor,b,g.time))return
  }
  return nearbyThreat(g,u,call)
}
