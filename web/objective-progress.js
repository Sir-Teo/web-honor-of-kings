import {mapStop} from './tower-route.js'
import {objectivePlan,objectiveRadius} from './objective-route.js'
import {objectiveStatus} from './objective-status.js'
import {actionBlocked,attackBuffer,basicReady,swingBlocked} from './attack-speed.js'

// A fixed objective outlasts its signal. A moving ally is tied to the
// original Protect signal for the duration of the walk.
export function startObjectiveWalk(g,trip){
  const {target,life,spawnAt,name}=trip.site
  const [stop]=trip.plan.stops
  const site=trip.site.assist?{...trip.site,refresh:g.time+.2}:{target,life,spawnAt,name}
  g.mapOrder([{...stop,objectiveWalk:site}],false)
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

// Unlike a fixed pit, a teammate can leave the advertised destination.
// Keep the order and queued stop identities intact for held Stop and Undo.
function redirect(g,order,site){
  const {target}=site
  const plan=objectivePlan(g,target,site)
  if(!plan)return false
  const [stop]=plan.stops,next=order.queue[0]
  if(next){
    const leg=mapStop(g,stop.goal,next.goal,next.attackMove,next.avoid)
    if(!leg)return false
    next.path=leg.path
  }
  order.goal=stop.goal
  g.player.route=stop.path
  site.x=target.x
  site.y=target.y
  site.refresh=g.time+.2
  return true
}

// Recheck before spending a step, after other actors move and on arrival
// at a stale goal. A fresh ping is never consent to follow another hero.
export function checkAssist(g,order,atGoal=false){
  const {player:u,time:t}=g
  const site=order.objectiveWalk,{target,signal,name}=site
  let message
  if(signal!==g.call||signal.heroTarget!==target||signal.type!=='gather'||t>=signal.until||
    u.life!==site.playerLife||!target.hp||target.life!==site.life||target.retired||
    target.team!==u.team||!g.heroes.includes(target))message='Protect ended'
  else if(Math.hypot(u.x-target.x,u.y-target.y)<=objectiveRadius(g,site)+1e-7)message='Near '+name
  else{
    const moved=Math.hypot(target.x-site.x,target.y-site.y)
    if(!atGoal&&(moved<.1||moved<2.5&&t<site.refresh))return true
    if(redirect(g,order,site))return true
    message='No safe approach'
  }
  const action=skipObjective(g,order)
  g.walkResult={text:message+(action==='Walk stopped'?'':' · '+action),state:'ended',
    goal:g.input.order?.goal,until:t+2,life:u.life}
  return false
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
  if(site.assist)return checkAssist(g,order)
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
