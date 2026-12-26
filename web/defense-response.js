import {dist} from './kits.js'
import {needsRetreat} from './difficulty.js'
import {targetable} from './targeting.js'
import {arrivalAt,walkReadyAt} from './travel-time.js'

// Removing the attacking wave restores the structure's damage reduction.
// Keep fighting local to the defense instead of chasing beyond the gate.
export function defenseTarget(g,u,d){
  let best,cost=Infinity
  for(const e of g.units){
    if(e.team!==1-u.team||(!e.hero&&e.kind!=='minion')||e.flight||
       !targetable(e,g.time)||!g.canPressure(u,e))continue
    const gap=dist(e,d)
    if(gap>d.range+2||dist(e,u)>14||g.concealed(e,u.team))continue
    const score=(gap>d.range?40:0)+(e.hero?20:0)+dist(e,u)+e.hp/e.max
    if(cost>score){best=e;cost=score}
  }
  return best??null
}

// A ranged guard already clearing the wave may never walk into cover.
// Use the same visible target as the bot, even with several troops nearby.
export function defenseReach(g,c,u){
  const range=c.objective.range,distance=dist(u,c)
  if(distance<=range)return range
  const reach=g.attackReach(u)
  if(distance>range+2+reach)return range
  const target=defenseTarget(g,u,c.objective)
  return target&&dist(u,target)<=reach?distance:range
}

function available(g,c,u,life){
  if(u.life!==life||!u.hp||u.retired||u.recall||u.retreat||needsRetreat(u)||u.teleport||
    g.portal.channel?.u===u||u.stun>=c.until||u.moonUntil>=c.until||u.beam>=c.until)return false
  const post=g.defenders?.get(u)
  return post?.life!==life||!post.order.objective.hp||post.order.objective===c.objective
}

function estimate(g,c,u){
  const range=defenseReach(g,c,u)
  // An attack windup delays a walk, but doesn't take a guard off post.
  if(dist(u,c)<=range)return Math.max(g.time,u.stun||0,u.moonUntil||0,u.beam||0)
  return arrivalAt(g,u,c,range)
}

function record(g,c,u,at){
  c.defenseArrivals.set(u,at)
  c.defenseChecks.set(u,{next:g.time+.5,lock:walkReadyAt(u),x:u.x,y:u.y})
}

function fill(g,c){
  const choices=[]
  for(const [u,life] of c.defenseReserve){
    if(!available(g,c,u,life)||dist(u,c)>34)continue
    const at=estimate(g,c,u)
    if(at<c.until)choices.push({u,at,distance:dist(u,c)})
  }
  choices.sort((a,b)=>a.at-b.at||a.distance-b.distance)
  for(const {u,at} of choices){
    if(c.responders.size>=2)break
    c.defenseReserve.delete(u)
    c.travelReserve?.delete(u)
    c.responders.set(u,u.life)
    record(g,c,u,at)
    c.replyUntil=Math.min(c.until,g.time+3)
  }
  c.nextDefenseFill=g.time+.5
}

export function assignDefense(g,c,allies){
  c.responders=new Map()
  c.defenseArrivals=new Map()
  c.defenseChecks=new Map()
  c.defenseReserve=new Map()
  c.replyUntil=Math.min(c.until,g.time+3)
  for(const u of allies)if(available(g,c,u,u.life))c.defenseReserve.set(u,u.life)
  fill(g,c)
}

// Travel helpers share the two seats and keep their own channel ETAs.
// Recheck a walk twice a second, or immediately on a new lock or displacement.
export function updateDefense(g,c){
  let lost=false
  for(const [u,life] of c.responders){
    if(u===c.portalHelper||u===c.teleportHelper)continue
    if(available(g,c,u,life)){
      const last=c.defenseChecks.get(u)
      if(last?.next>g.time&&last.lock>=walkReadyAt(u)&&dist(u,last)<=4)continue
      const at=estimate(g,c,u)
      if(at<c.until){
        record(g,c,u,at)
        continue
      }
    }
    c.responders.delete(u)
    c.defenseArrivals.delete(u)
    c.defenseChecks.delete(u)
    c.replyUntil=Math.min(c.until,g.time+3)
    lost=true
  }
  if(c.responders.size<2&&c.defenseReserve.size&&(lost||g.time>=c.nextDefenseFill))fill(g,c)
}
