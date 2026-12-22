import {inCombat} from './match-clock.js'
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
  if(!u.darkReign||!(u.reign>t+1e-8))return 0
  return inCombat(u,t)?.1:.15
}

export const stealGold=60

// Record actual HP removed, before the lethal hit changes the boss's life.
// Decay both teams' credit proportionally when the pit heals between hits.
// This also handles a full reset without any per-frame accounting.
export function recordPitDamage(b,team,damage){
  if(!b.contest||b.contest.life!==b.life||b.hp===b.max)
    b.contest={life:b.life,loss:[0,0]}
  const {loss}=b.contest
  const prior=loss[0]+loss[1],missing=b.max-b.hp
  if(prior>missing){
    loss[0]*=missing/prior
    loss[1]*=missing/prior
  }
  loss[team]+=damage
}

export function awardSteal(g,u,b,event){
  if(!u.hero||!(b.contest?.loss[1-u.team]>b.max/2+1e-8))return
  event.steal=stealGold
  u.gold+=stealGold
  if(u===g.player){
    g.effect('gold',u,u,'#ffdf79',1.7,1,'+'+stealGold+'g').curve='kill'
    g.cue(u,'kill-bonus')
  }
}
