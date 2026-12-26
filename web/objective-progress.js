import {mapStop} from './tower-route.js'
import {objectiveStatus} from './objective-status.js'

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
       u.recall||u.teleport||order?.goal!==result.goal||input.order?.target)g.walkResult=null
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
  if(!order.queue.length&&site.spawnAt>g.time)
    g.walkResult={name:site.name,state:'waiting',until:site.spawnAt,life:g.player.life}
}
