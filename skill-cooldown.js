import {timeReduction} from './sun-bin.js'

export const azureMana=.03
export const azureReduction=.2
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
