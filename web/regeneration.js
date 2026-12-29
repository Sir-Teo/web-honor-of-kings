import {recoveryRate} from './kits.js'
import {impactTime,matchSecond} from './match-clock.js'
import {healthRegen} from './progression.js'
import {azureActive,azureMana} from './skill-cooldown.js'

const period=t=>Math.floor(matchSecond(t)/5)
export const regenCount=(start,end)=>period(end)-period(start)
export const nextRegenAt=t=>impactTime(t,5*(period(t)+1)-t)

// Passive regeneration has no combat text, source hero or assist credit.
// Return only the five-second heal, separate from continuous equipment gains.
export function regenerate(u,t,dt,regenTicks){
  if(!u.hp)return 0
  const before=u.hp
  if(regenTicks&&u.hp<u.max)u.hp=Math.min(u.max,u.hp+healthRegen(u)*regenTicks*recoveryRate(u,t))
  const gain=u.hp-before
  if(u.magicItems?.has(1226)){
    u.hp=Math.min(u.max,u.hp+u.max*dt*(u.mana>=u.maxMana?.01:.005)*recoveryRate(u,t))
    u.mana=Math.min(u.maxMana,u.mana+dt*u.maxMana*.015)
  }
  if(u.maxMana){
    const rate=.005+(azureActive(u,t)?azureMana:0)
    u.mana=Math.min(u.maxMana,u.mana+dt*u.maxMana*rate+(u.boots===1424?dt*2:0))
  }
  return gain
}
