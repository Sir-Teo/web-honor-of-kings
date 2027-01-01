// Unlearned ranks preview the first cast. Recasts and free casts are
// handled by the caller, since their eligibility depends on the action.
export function rankCost(hero,i,rank){
  return hero.cost[i]+(hero.costStep?.[i]??0)*Math.max(0,rank-1)
}

export const skillCost=(u,i)=>rankCost(u.hero,i,u.ranks?.[i]??1)

// Use the same unrounded mana as Match.cast. Even a fraction below
// the price still needs one more displayed point. Recasts are free.
export function manaHint(p,i,mode){
  if(mode||!p.ranks[i])return ''
  const missing=skillCost(p,i)-p.mana
  return missing>0?'Need '+Math.ceil(missing)+' more MP':''
}

export function manaRange(hero,i){
  const min=hero.cost[i],max=rankCost(hero,i,i===2?3:6)
  return (max===min?min:min+'–'+max)+' MP'
}
