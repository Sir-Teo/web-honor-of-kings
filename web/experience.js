import {heroLevels,streaks} from './assets/match-progression.js'

export const levelReward=v=>heroLevels[(v.level||1)-1]
export const streak=v=>streaks[v.bountyStep||0]
export const heroDefeatXP=v=>Math.floor(levelReward(v).xp*streak(v).xp/10000)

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
  // Fractional catch-up and roaming rewards can leave a complete bar
  // just below a whole point and delay its level-up by another payment.
  const earned=withCatchUp(amount,catchUpPercent(g,u,highest))
  const balance=u.xp+earned
  const whole=Math.round(balance)
  u.xp=Math.abs(balance-whole)<1e-8?whole:balance
  return earned
}
