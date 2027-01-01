import {inCombat} from './match-clock.js'
import {riverActions} from './assets/river-actions.js'
export const bondPenalty=early=>riverActions.bond.penalty[early?0:1]
export const bondDuration=riverActions.bond.duration/1000
// Snapshot the penalty when the boss falls. It can span a pit transition.
export const bossMultiplier=(u,v,t)=>v.boss&&u.primalUntil>t?1-bondPenalty(u.primalEarly):1
export function reignDamage(u,hero){
  const {hero:heroes,other}=riverActions.reign
  const [base,growth]=(hero?heroes:other)[u.darkReign?1:0]
  return base+u.level*growth
}
const [combatSpeed,extraSpeed]=riverActions.reign.speed
export const reignCombat=combatSpeed/10000,reignRoaming=(combatSpeed+extraSpeed)/10000
export function reignSpeed(u,t){
  if(!u.darkReign||!(u.reign>t+1e-8))return 0
  return inCombat(u,t)?reignCombat:reignRoaming
}

const stealGold=60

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
  if(u===g.player)g.cue(u,'kill-bonus')
  return stealGold
}
