import {advanceTime,tickRate} from './match-clock.js'
import {recoveryRate,restore} from './kits.js'
import {traceAmount} from './traceless.js'

// Passive item healing only pays the part of this step inside its
// window. Share the deadline with the HUD and damage previews.
export function itemHeal(at,duration,total){
  return {at,end:advanceTime(at,duration),rate:total/duration}
}
export function itemHealAmount(heal,t,dt){
  return heal.rate*Math.max(0,Math.min(t,heal.end)-Math.max(heal.at,t-dt))
}
export function tickItemHeal(g,u,heal,dt){
  restore(g,u,itemHealAmount(heal,g.time,dt),null,false)
  return g.time>=heal.end?null:heal
}

export const healingItems=(u,t)=>u.traceUntil>t&&u.traceRegen>0||u.punisherHeal?.end>t||u.guardHeal?.end>t

// Trace, weapon, then defense. Bloodline can cross a tier between
// grants, and a queued pulse can fill some of the space before them.
export function itemFlow(u,t){
  if(!healingItems(u,t))return
  const dt=1/tickRate,weapon=u.punisherHeal,guard=u.guardHeal
  const end=Math.max(u.traceUntil||0,weapon?.end||0,guard?.end||0)
  let tick=1
  return {
    next:advanceTime(t,dt),trace:0,punisher:0,guardian:0,
    grant(key,hp,amount){
      const gain=Math.min(u.max-hp,amount*recoveryRate(u,this.next,hp))
      this[key]+=gain
      return hp+gain
    },
    apply(hp){
      const at=this.next
      if(u.traceRegen&&u.traceUntil>at-dt)hp=this.grant('trace',hp,traceAmount(u,at,dt))
      if(weapon&&weapon.end>at-dt)hp=this.grant('punisher',hp,itemHealAmount(weapon,at,dt))
      if(guard&&guard.end>at-dt)hp=this.grant('guardian',hp,itemHealAmount(guard,at,dt))
      this.next=at>=end?Infinity:advanceTime(t,++tick/tickRate)
      return hp
    }
  }
}
