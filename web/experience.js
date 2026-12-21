// The leader can be an ally, an enemy or waiting to respawn. Snapshot
// before paying a tick so a level-up cannot favor the later roster slots.
export function highestLevel(g){
  let highest=1
  for(const h of g.heroes)if(h.level>highest)highest=h.level
  return highest
}

export function catchUpPercent(g,u,highest=highestLevel(g)){
  if(g.practice)return 0
  const gap=highest-u.level
  return gap>=2?40:gap===1?10:0
}

// Retain fractions from small payments such as roaming income. Round
// sharing and equipment modifiers in their usual order before this step.
export const withCatchUp=(amount,percent=0)=>amount+amount*percent/100
export function awardXP(g,u,amount,highest){
  u.xp+=withCatchUp(amount,catchUpPercent(g,u,highest))
}
