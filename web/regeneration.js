import {recoveryRate} from './kits.js'
import {healthRegen} from './progression.js'
import {azureActive,azureMana} from './skill-cooldown.js'

// Passive regeneration has no combat text, source hero or assist credit.
// The live tick and Starburst's private resource forecast use the same caps.
export function regenerate(u,t,dt,regenTicks){
  if(!u.hp)return
  if(regenTicks&&u.hp<u.max)u.hp=Math.min(u.max,u.hp+healthRegen(u)*regenTicks*recoveryRate(u,t))
  if(u.magicItems?.has(1226)){
    u.hp=Math.min(u.max,u.hp+u.max*dt*(u.mana>=u.maxMana?.01:.005)*recoveryRate(u,t))
    u.mana=Math.min(u.maxMana,u.mana+dt*u.maxMana*.015)
  }
  if(u.maxMana){
    const rate=.005+(azureActive(u,t)?azureMana:0)
    u.mana=Math.min(u.maxMana,u.mana+dt*u.maxMana*rate+(u.boots===1424?dt*2:0))
  }
}
