// The next phase can already be on the scoreboard while the old boss is down.
export function bossGold(buff,dark){
  if(buff==='storm')return 170
  if(buff==='tyrant')return dark?136:71
  return dark?58:34
}

// Snapshot the penalty when the boss falls. It can span a pit transition.
export const bossMultiplier=(u,v,t)=>v.boss&&u.primalUntil>t?(u.primalEarly?.5:.4):1
export function reignDamage(u,hero){
  const scale=u.level+2
  return scale*(u.darkReign?(hero?30:50):(hero?10:30))
}
export function reignSpeed(u,t){
  if(!u.darkReign||!(u.reign>t))return 0
  return u.lastFight>t-5?.1:.15
}
