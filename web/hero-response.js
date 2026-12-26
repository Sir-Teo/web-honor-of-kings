import {dist} from './kits.js'
import {needsRetreat} from './difficulty.js'
import {roamRange} from './roaming.js'
import {speedToward} from './movement.js'
import {arrivalAt} from './travel-time.js'
import {secondsLeft} from './match-clock.js'

// Named Attack and Protect calls follow one visible hero. Keep a reserve
// from the original group so neither a late arrival nor a respawn can join.
function available(g,c,u,life){
  if(u.life!==life||!u.hp||u.retreat||needsRetreat(u)||u.recall||u.teleport||
    g.portal.channel?.u===u||u.stun>=c.until||u.moonUntil>=c.until)return false
  const post=g.defenders?.get(u)
  if(!post||post.life!==u.life||!post.order.objective.hp)return true
  const gate=post.order.objective
  return dist(gate,c)<=gate.range+2
}

function reach(g,c,u){
  return c.type==='attack'?g.attackReach(u):2.5
}

function fill(g,c){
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
    if(c.responders.size>=2)break
    c.reserve.delete(u)
    c.responders.set(u,u.life)
    c.arrivals.set(u,at)
  }
  c.replyUntil=Math.min(c.until,g.time+3)
  c.nextEstimate=g.time+.5
}

export function assignHeroes(g,c,allies){
  c.reserve=new Map()
  c.responders=new Map()
  c.arrivals=new Map()
  for(const u of allies)if(available(g,c,u,u.life))c.reserve.set(u,u.life)
  fill(g,c)
}

export function updateHeroes(g,c){
  let lost=false
  for(const [u,life] of c.responders){
    if(available(g,c,u,life))continue
    c.responders.delete(u)
    c.arrivals.delete(u)
    lost=true
  }
  // Recompute only while the reply is on screen. Moving the marker
  // updates the estimate without pulling healthy responders off the call.
  if(!lost&&(g.time<c.nextEstimate||g.time>=c.replyUntil))return
  for(const u of c.responders.keys())c.arrivals.set(u,arrivalAt(g,u,c,reach(g,c,u)))
  if(lost)fill(g,c)
  else c.nextEstimate=g.time+.5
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
