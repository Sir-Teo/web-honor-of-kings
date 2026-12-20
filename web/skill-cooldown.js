import {timeReduction} from './sun-bin.js'

export const cooldownFactor=u=>Math.max(.6,u.haste-(u.auraSpeed||0)*.0075-timeReduction(u))

export function skillCooldown(u,i,t){
  const rank=Math.max(1,u.ranks[i])
  const base=u.hero.skills[i][1]-u.hero.cdStep[i]*(rank-1)
  return base*cooldownFactor(u)*(u.azure>t?.8:1)
}
