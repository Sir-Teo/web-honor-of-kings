import {campActions} from './assets/camp-actions.js'
import {timeReduction} from './sun-bin.js'

const {azure,duration}=campActions.behavior.buffs
export const azureMana=azure.mana/10000
export const azureReduction=azure.reduction/10000
const period=azure.period/1000
// Count payments in (start,end]. The grant or transfer resets the phase,
// and the last payment coincides with expiry.
const paid=(until,t)=>Math.floor((Math.min(t,until)-until+duration/1000+1e-8)/period)
export function azurePulses(u,start,end){
  if(!(u.azure>start+1e-8))return 0
  return Math.max(0,paid(u.azure,end)-Math.max(0,paid(u.azure,start)))
}
export const nextAzureAt=(u,t)=>u.azure-duration/1000+(paid(u.azure,t)+1)*period
export const azureActive=(u,t)=>u.azure>t+1e-8

// Equipment, Arcana, Agility, Time Flux and Azure all share the same cap.
// Build-only reports omit the match clock and therefore skip Azure.
export function cooldownFactor(u,t){
  const base=u.haste-(u.auraSpeed||0)*.0075-timeReduction(u)
  return Math.max(.6,base-(azureActive(u,t)?azureReduction:0))
}

export function skillCooldown(u,i,t){
  const rank=Math.max(1,u.ranks[i])
  const base=u.hero.skills[i][1]-u.hero.cdStep[i]*(rank-1)
  return base*cooldownFactor(u,t)
}
