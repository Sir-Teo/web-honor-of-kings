import {recoveryRate} from './kits.js'
import {impactTime,matchSecond} from './match-clock.js'
import {healthRegen,manaRegen} from './progression.js'
import {azurePulses,azureMana} from './skill-cooldown.js'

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
  }
  if(u.maxMana){
    const azure=azurePulses(u,t-dt,t)*u.maxMana*azureMana
    // Repeated frame additions can leave a fully paid cast a fraction
    // of a billionth short. Keep real fractional costs and gains intact.
    const mana=u.mana+dt*manaRegen(u)/5+azure,whole=Math.round(mana)
    u.mana=Math.min(u.maxMana,Math.abs(mana-whole)<1e-9?whole:mana)
  }
  return gain
}
