import {dist} from './kits.js'
import {commonSkills,smiteThreshold} from './common.js'
import {needsRetreat} from './difficulty.js'
import {speedToward} from './movement.js'
import {arrivalAt,walkReadyAt} from './travel-time.js'
import {targetable} from './targeting.js'
import {smitePriority} from './objective-smite.js'
import {phaseOf} from './river-clock.js'
import {attackEdge} from './ground-route.js'
import {wouldReset} from './jungle.js'

// The marker can outlast a departing monster. A rally for the next
// stage of the same pit must not inherit the old stage's departure.
function joinUntil(call){
  const b=call.objective
  const end=b.buff==='sprite'?600:b.boss&&!b.training?phaseOf(b).until:null
  return end==null||call.spawnAt>=end?call.until:Math.min(call.until,end-1e-8)
}

function available(g,u,call){
  const post=g.defenders?.get(u)
  if(post?.life===u.life&&post.order.objective.hp)return false
  return u.hp&&!u.retreat&&!needsRetreat(u)&&!u.recall&&!u.teleport&&g.portal.channel?.u!==u&&
    !(u.stun>=call.joinUntil||u.moonUntil>=call.joinUntil||u.beam>=call.joinUntil)
}

// Use the advertised point for a rally, even if an unseen monster has
// wandered from it. Walk to the waiting radius before spawn, otherwise
// stop at attack range. The estimate never relies on a future dash.
function approachRange(g,u,call){
  if(call.spawnAt)return 2.5
  const b=call.objective,reach=g.attackReach(u)
  // A bot won't open across a bank if the golem would reset. Estimate
  // the walk into its retaliation range until a safe pull becomes possible.
  if(b.kind==='golem'&&!b.aggro&&reach>b.range){
    const edge=attackEdge(u,call,reach)
    if(!edge||wouldReset(b,edge))return b.range
  }
  return reach
}

const priorityFor=(u,call)=>u.silence>=call.joinUntil?0:smitePriority(u,call.joinUntil)

function approachAt(g,u,call,reach,priority){
  let at=arrivalAt(g,u,call,reach)
  const radius=commonSkills.smite.radius
  if(!call.spawnAt&&priority&&reach<radius){
    // Smite can still be cast in place during a shot windup.
    const cast=dist(u,call)<=radius?Math.max(g.time,u.stun,u.moonUntil||0,u.beam||0):arrivalAt(g,u,call,radius)
    at=Math.min(at,Math.max(u.commonReady,u.silence||0,cast))
  }
  return at
}

function arrival(g,u,call){
  const priority=priorityFor(u,call)
  const distance=dist(u,call)
  if(distance>14&&u.heroCombat>g.time-2)return
  if(distance>34&&!(priority&&call.objective.boss&&call.spawnAt>g.time))return
  const at=approachAt(g,u,call,approachRange(g,u,call),priority)
  // A distant jungler can rotate early for a scheduled river boss.
  // Do not commit a late helper or pull a laner across the map.
  if(distance>34&&at>call.spawnAt)return
  if(!(at<call.joinUntil))return
  return {u,distance,cost:at-priority/speedToward(g,u,call)}
}

// Fill vacant slots without re-ranking allies who are already on their
// way. An interrupted responder cannot rejoin on a new life.
export function assignObjective(g,call){
  call.joinUntil=joinUntil(call)
  const choices=[]
  for(const u of g.heroes){
    if(u===g.player||u.team!==g.player.team||call.dispatched.has(u)||!available(g,u,call))continue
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
  call.routeChecks=new Map()
}

// Recruitment distance and recent combat only matter when volunteering.
// Recheck committed walks twice a second, or sooner on a new movement lock.
function onTime(g,u,call){
  const reach=approachRange(g,u,call)
  if(dist(u,call)<=reach)return true
  const lock=walkReadyAt(u)
  const priority=priorityFor(u,call),last=call.routeChecks.get(u)
  if(last?.next>g.time&&last.lock>=lock&&last.priority===priority)return true
  const at=approachAt(g,u,call,reach,priority)
  if(!(at<call.joinUntil)){
    const threat=guardTarget(g,u,call)
    if(!threat||dist(u,threat)>g.attackReach(u))return false
  }
  call.routeChecks.set(u,{next:g.time+.5,lock,priority})
  return true
}

export function updateObjective(g,call){
  let lost=false
  for(const [u,life] of call.responders){
    if(u.life===life&&available(g,u,call)&&onTime(g,u,call))continue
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
