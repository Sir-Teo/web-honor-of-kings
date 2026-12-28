import {advanceTime} from './match-clock.js'
import {restore} from './kits.js'

export const traceDuration=u=>u.hero.range>4?2.5:1.25
export const traceGrace=.5

export function traceless(u,t){
  const lost=(u.recentLoss||[]).reduce((n,hit)=>hit.at>t-3?n+hit.amount:n,0)
  u.traceUntil=advanceTime(t,traceDuration(u))
  u.traceRegen=130*(1+(u.level-1)/14)+.06*lost
  u.traceBreak=0
}

// Shorten the shared deadline immediately so vision, speed, healing and
// replays all switch on the same tick. Repeated attacks cannot extend it.
export function breakStealth(u,t){
  const end=advanceTime(t,traceGrace)
  if(u.traceUntil>end)u.traceUntil=u.traceBreak=end
}

export const traceAmount=(u,at,dt)=>Math.max(0,dt-Math.max(0,at-u.traceUntil))*u.traceRegen

export function traceTick(g,u,dt){
  const amount=traceAmount(u,g.time,dt)
  if(amount>0)restore(g,u,amount,null,false)
  if(g.time>=u.traceUntil)u.traceUntil=u.traceBreak=0
}
