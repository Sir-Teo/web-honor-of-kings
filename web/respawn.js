import {secondsLeft,tenthsLeft} from './match-clock.js'

// Match clock at defeat, frozen for that life. Regional balance notes give
// the opening steps and late cap. Interpolate the 4–20 minute interval.
export function respawnDelay(time){
  const step=Math.floor((time+1e-8)/30)
  if(step<8)return Math.round(80*1.11**step)/10
  if(step<40)return Math.round(10*(20+(step-8)*26/32))/10
  return Math.min(60,46+Math.floor((step-40)/2))
}

export {secondsLeft as respawnSeconds}

// Keep the personal countdown and route planner on the same tick. Round
// up through the last playable fraction, including an off-grid deadline.
export function respawnClock(u,t){
  return (u.deadUntil-t<=3+1e-8?tenthsLeft(u.deadUntil,t):secondsLeft(u.deadUntil,t))+'s'
}

export function respawnProgress(u,t){
  const start=u.defeat?.at
  if(u.hp||u.sanctuary||!(u.deadUntil>start))return 0
  return Math.max(0,Math.min(1,(u.deadUntil-t)/(u.deadUntil-start)))
}

// Practice returns heroes to the drill, although Recall still goes home.
export function trainingPosition(u){
  const [x,y]=u.trainingSpot??(u.team?[52,48]:[48,52])
  return {x,y}
}

export function awaitingSpawn(g){
  const u=g.player
  return !u.hp&&!u.sanctuary&&u.deadUntil>g.time&&g.winner===null&&!g.botPlayer
}

export function routeOrigin(g){
  if(!awaitingSpawn(g))return g.player
  return g.practice?trainingPosition(g.player):g.player.spawn
}

// Pending commands stay separate from live movement, spectator controls
// and the path the hero was following at defeat.
export function routeOrder(g){
  if(g.player.hp)return g.input.order
  const plan=g.input.respawnRoute
  if(!plan||plan.life!==g.player.life||!awaitingSpawn(g))return
  // Match.respawn rejects a changed origin. A newly queued stop must
  // start at the new spawn instead of extending a discarded route.
  const from=routeOrigin(g)
  if(plan.x===from.x&&plan.y===from.y)return plan
}
