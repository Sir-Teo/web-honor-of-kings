import {dist} from './kits.js'
import {targetable} from './targeting.js'
import {approachLength} from './ground-route.js'
import {speedToward} from './movement.js'
import {needsRetreat} from './difficulty.js'

// A wave call expires after seven seconds. Measure to attack range via
// the walkable ground, including time still locked in place. The estimate
// is for the visible formation now, without guessing its next pursuit.
function arrival(g,u,m,reach){
  if(!targetable(m,g.time)||m.flight||!g.canPressure(u,m))return Infinity
  const lock=Math.max(g.time,u.stun||0,u.moonUntil||0,u.walkFrom||0,u.shotReady||0)
  const walk=approachLength(u,m,reach)
  return lock-g.time+(walk?walk/speedToward(g,u,m):0)
}

export function waveResponders(g,allies,call){
  const choices=[]
  for(const u of allies){
    if(u.retreat||needsRetreat(u)||u.teleport||g.portal.channel?.u===u)continue
    // A call about a different lane must not strip the last gate of
    // its defender. A wave already at the defended structure is local.
    const post=g.defenders?.get(u)
    const d=post?.life===u.life&&post.order.objective
    if(d?.hp&&d.lane!==call.waveTarget.lane&&!call.squad.some(m=>dist(d,m)<=d.range+2))continue
    const reach=g.attackReach(u)
    let eta=Infinity
    for(const m of call.squad)eta=Math.min(eta,arrival(g,u,m,reach))
    if(eta<call.until-g.time)choices.push({u,eta})
  }
  return choices.sort((a,b)=>a.eta-b.eta).slice(0,2).map(c=>c.u)
}
