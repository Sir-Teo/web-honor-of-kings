import {dist} from './kits.js'
import {needsRetreat} from './difficulty.js'
import {roamRange} from './roaming.js'
import {speedToward} from './movement.js'
import {arrivalAt,walkReadyAt} from './travel-time.js'
import {secondsLeft} from './match-clock.js'

// Named Attack and Protect calls follow one visible hero. Keep a reserve
// from the original group so neither a late arrival nor a respawn can join.
function available(g,c,u,life){
  if(u.life!==life||!u.hp||u.retired||u.retreat||needsRetreat(u)||u.recall||u.teleport||
    g.portal.channel?.u===u||u.stun>=c.until||u.moonUntil>=c.until||u.beam>=c.until)return false
  const post=g.defenders?.get(u)
  if(!post||post.life!==u.life||!post.order.objective.hp)return true
  const gate=post.order.objective
  return dist(gate,c)<=gate.range+2
}

function reach(g,c,u){
  return c.type==='attack'?g.attackReach(u):2.5
}

function record(g,c,u,at){
  c.arrivals.set(u,at)
  c.heroChecks.set(u,{x:u.x,y:u.y,lock:walkReadyAt(u),reach:reach(g,c,u)})
}

function release(c,u){
  c.responders.delete(u)
  c.arrivals.delete(u)
  c.heroChecks.delete(u)
}

function fill(g,c,late){
  const choices=[]
  for(const [u,life] of c.reserve){
    if(!available(g,c,u,life))continue
    const distance=dist(u,c)
    if(distance>34)continue
    const range=reach(g,c,u),at=arrivalAt(g,u,c,range)
    if(!(at<c.until))continue
    // The aura preference affects priority only. It never makes an
    // unreachable ally eligible or changes the arrival estimate.
    let cost=at-g.time
    if(c.type==='gather'){
      const bonus=u.roam?.aura&&u.hp>=u.max*.5&&!(u.stun>g.time)?roamRange:0
      cost=Math.max(0,cost+(Math.min(distance,range)-bonus)/speedToward(g,u,c))
    }
    choices.push({u,at,cost,distance})
  }
  choices.sort((a,b)=>a.cost-b.cost||a.distance-b.distance)
  for(const {u,at} of choices){
    // Fill vacancies first. Only release a delayed helper when a reserve
    // can actually arrive before expiry, starting with the longest delay.
    if(c.responders.size>=2){
      if(!late.length)break
      release(c,late.pop())
    }
    c.reserve.delete(u)
    c.responders.set(u,u.life)
    record(g,c,u,at)
    c.replyUntil=Math.min(c.until,g.time+3)
  }
}

export function assignHeroes(g,c,allies){
  c.reserve=new Map()
  c.responders=new Map()
  c.arrivals=new Map()
  c.heroChecks=new Map()
  c.replyUntil=Math.min(c.until,g.time+3)
  for(const u of allies)if(available(g,c,u,u.life))c.reserve.set(u,u.life)
  updateHeroes(g,c)
}

export function updateHeroes(g,c){
  // The order outlasts its reply. Recheck twice a second, or sooner if
  // a lock, range change or displacement invalidates a committed walk.
  let due=!(g.time<c.nextEstimate)||dist(c,c.lastMarker)>4
  for(const [u,life] of c.responders){
    if(!available(g,c,u,life)){
      release(c,u)
      c.replyUntil=Math.min(c.until,g.time+3)
      due=true
    }else if(!due){
      const last=c.heroChecks.get(u)
      due=last.lock<walkReadyAt(u)||last.reach!==reach(g,c,u)||dist(u,last)>4
    }
  }
  if(!due)return
  const late=[]
  for(const u of c.responders.keys()){
    const radius=reach(g,c,u),at=arrivalAt(g,u,c,radius)
    record(g,c,u,at)
    // A swing can delay the next step without moving a helper off duty.
    if(at>=c.until&&dist(u,c)>radius)late.push(u)
  }
  if(c.reserve.size&&(late.length||c.responders.size<2)){
    late.sort((a,b)=>c.arrivals.get(a)-c.arrivals.get(b))
    fill(g,c,late)
  }
  c.nextEstimate=g.time+.5
  c.lastMarker={x:c.x,y:c.y}
}

export function heroReplyText(g,c){
  const names=[]
  for(const [u,life] of c.responders){
    if(!available(g,c,u,life))continue
    const at=c.arrivals.get(u)
    // A dash or a moving target can close the gap between estimates.
    const nearby=dist(u,c)<=reach(g,c,u)
    const status=nearby?(c.type==='attack'?'in range':'nearby'):
      at<c.until?'~'+Math.max(1,secondsLeft(at,g.time))+'s':'delayed'
    names.push(u.hero.name+' '+status)
  }
  return names.join(' · ')||'No allies available'
}
