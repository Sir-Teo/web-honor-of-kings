import {secondsLeft,tenthsLeft} from './match-clock.js'
import {heroGrowth} from './assets/match-progression.js'

// Interpret the first hero growth rate against a 15 s base. As with
// unit growth, the first row also covers time before its timestamp.
export function respawnDelay(time){
  const {interval,scales}=heroGrowth
  const row=Math.floor((time+1e-8)*1000/interval)-1
  const rate=scales[Math.max(0,Math.min(row,scales.length-1))]
  return Math.floor(15000*rate/10000)/1000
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
