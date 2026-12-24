import {advanceTime} from './match-clock.js'
import {barrageReady} from './luban-chain.js'
import {enemyDistance} from './targeting.js'

export const daybreakDuration=5
export const extraReach=1.25
export const daybreakSpeed=sunpool=>sunpool?.4:.2
export const sunpoolRadius=4
export const sunpoolPower=u=>.3*u.atk

export function startDaybreak(u,t){
  u.daybreakUntil=advanceTime(t,daybreakDuration)
  u.sunpool=u.activeItem===1156
}

// Strafe is a fixed firing lane. Melee heroes still get movement speed.
export function daybreakBonus(u,t){
  return u.daybreakUntil>t&&u.hero?.range>4&&!(u.hero.id===112&&barrageReady(u,t))?extraReach:0
}

export const sunpoolActive=(u,t)=>u.sunpool&&u.daybreakUntil>t&&u.hero?.range>4

// The extra hit is chosen at contact around the original victim, even
// when that hit defeated it. Keep spawn order for equal distances.
export function sunpoolTarget(g,u,v,t=g.time,hidden){
  if(!sunpoolActive(u,t)||v.kind==='tower'||v.kind==='base')return
  let target,best=Infinity
  for(const e of g.units){
    if(e===v||e.kind==='tower'||e.kind==='base')continue
    const d=enemyDistance(u,e,v,sunpoolRadius,t)
    if(d<0||d>=best||(hidden?hidden.has(e):g.concealed(e,u.team)))continue
    best=d
    target=e
  }
  return target
}
