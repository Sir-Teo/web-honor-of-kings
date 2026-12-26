import {mapStop} from './tower-route.js'
import {objectiveStatus} from './objective-status.js'
import {actionBlocked,attackBuffer,basicReady,swingBlocked} from './attack-speed.js'

// Keep the accepted spawn and life only on the objective leg. The call
// can expire or turn from Assemble into Attack before the hero arrives.
export function startObjectiveWalk(g,trip){
  const {target,life,spawnAt,name}=trip.site
  const [stop]=trip.plan.stops
  g.mapOrder([{...stop,objectiveWalk:{target,life,spawnAt,name}}],false)
}

// Preserve the user's remaining stops. Their paths start at the old pit,
// so only the first connection needs to be recomputed. If a safe shortcut
// is impossible, keep the original point as an ordinary waypoint.
function skipObjective(g,order){
  delete order.objectiveWalk
  if(!order.queue.length){
    if(g.player.hp){
      g.input.order=null
      g.player.route=null
    }else g.input.respawnRoute=null
    return 'Walk stopped'
  }
  const next=order.queue[0]
  // At the respawn deadline the countdown can already be over while
  // the hero is still at their defeat point. Use the saved plan origin.
  const stop=mapStop(g,g.player.hp?g.player:order,next.goal,next.attackMove,true)
  if(!stop)return 'Keeping route'
  order.queue.shift()
  order.goal=stop.goal
  order.attackMove=stop.attackMove
  order.avoid=true
  order.stuck=0
  if(g.player.hp)g.player.route=stop.path
  else order.path=stop.path
  return 'Next stop'
}

export function checkObjectiveWalk(g){
  const {input,player:u}=g
  const order=u.hp?input.order:input.respawnRoute
  if(g.walkResult){
    const result=g.walkResult
    if(g.time>=result.until||u.life!==result.life||input.move.x||input.move.y||input.attack||
       u.recall||u.teleport||order?.goal!==result.goal||input.order?.target||
       result.site&&(input.lock||objectiveStatus(g,result.site)))g.walkResult=null
  }
  const site=order?.objectiveWalk
  if(!site||g.winner!=null||!u.hp&&order.life!==u.life)return
  const reason=objectiveStatus(g,site)
  if(!reason)return
  const action=skipObjective(g,order)
  g.walkResult={text:site.name+' '+reason.toLowerCase()+' · '+action,state:'ended',
    goal:(u.hp?input.order:input.respawnRoute)?.goal,until:g.time+5,life:u.life}
}

export function reachedObjective(g,order){
  const site=order.objectiveWalk
  delete order.objectiveWalk
  if(order.queue.length||g.input.lock)return
  // Arrival only offers a command. Early arrivals get the same short
  // opportunity once the advertised spawn has actually appeared.
  const at=Math.max(g.time,site.spawnAt??0)
  g.walkResult={site,state:'arrived',at,until:at+5,life:g.player.life}
}

// Return the exact offer or lock to bind to a physical press. An existing
// selection, a later life or a different creature cannot inherit a lift.
export function objectiveFocus(g){
  const {input,player:u,time:t,walkResult:r}=g
  if(g.practice||g.replay||g.botPlayer||g.winner!=null||!u.hp||input.order||
     input.aiming||input.preview||input.movePreview||input.camera||input.precision||
     input.move.x||input.move.y||input.attack||input.bufferedSkill||u.recall||u.teleport)return
  if(input.lock){
    const {source,target,life}=input.lock
    if(source==='objective'&&target.life===life&&g.lockable(target))return input.lock
    return
  }
  if(r?.state!=='arrived'||u.life!==r.life||t<r.at||t>=r.until||input.bufferedAttack||
     u.stun>t||u.moonUntil>t||u.chargingAt!=null||actionBlocked(g,u,t)||swingBlocked(u,t)||
     !basicReady(u,t+attackBuffer))return
  const {target:b,life}=r.site
  if(b.life===life&&g.lockable(b)&&Math.hypot(u.x-b.x,u.y-b.y)<=g.attackReach())return r
}

export function useObjectiveFocus(g,offer){
  if(!offer||objectiveFocus(g)!==offer)return false
  if(offer===g.input.lock)return g.lockTarget(null)
  if(!g.tapLock(offer.site.target,'objective'))return false
  g.walkResult=null
  return true
}
