import {advanceTime,tickRate} from './match-clock.js'
import {recoveryRate,restore} from './kits.js'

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

const traceAmount=(u,at,dt)=>Math.max(0,dt-Math.max(0,at-u.traceUntil))*u.traceRegen

export function traceTick(g,u,dt){
  const amount=traceAmount(u,g.time,dt)
  if(amount>0)restore(g,u,amount,null,false)
  if(g.time>=u.traceUntil)u.traceUntil=u.traceBreak=0
}

// Shared by bar forecasts and hit projections. Each step can cross
// a Bloodline tier or a healing penalty. The last melee tick is partial.
export function traceFlow(u,t){
  if(!(u.traceUntil>t&&u.traceRegen>0))return
  let tick=1
  return {
    next:advanceTime(t,1/tickRate),
    apply(hp){
      const at=this.next
      const gain=traceAmount(u,at,1/tickRate)*recoveryRate(u,at,hp)
      this.next=at>=u.traceUntil?Infinity:advanceTime(t,++tick/tickRate)
      return Math.min(u.max,hp+gain)
    }
  }
}
