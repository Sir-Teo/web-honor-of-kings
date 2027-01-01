import {consortYuActions} from './assets/consort-yu-actions.js'

// Shared by combat and read-only attack forecasts. Keep status changes
// independent of projectile and equipment initialization.
const slows=['smiteSlow','scarSlow','impactSlow','maimSlow','freezeSlow','cinderSlow','dianSlow','brandSlow','daggerSlow','thrustUntil','mechSlow','hammerSlow','lapseSlow','timeSlow',
  'coldUntil','shockUntil','bombSlow','grenadeSlow','mirrorUntil','vaultSlow','dryadSlow','slamSlow','slow','frostEnd',
  'halberdSlow','chill','featherSlow','siegeSlow','sunSlow','vanguardSlow']
// The large boar and lizard refresh one slow. A cleanse removes every
// stack together and gives Dian Wei one control break for this effect.
export const campPenalty=(u,t)=>u.campSlow>t+1e-8?.05*u.campStacks:0

// Sprint, cleanses and passives must all recognize the same active slows.
export const slowed=(u,t)=>u.campSlow>t+1e-8||u.smiteSlow>t||u.scarSlow>t||u.impactSlow>t||u.maimSlow>t||
  u.freezeSlow>t||u.cinderSlow>t||u.dianSlow>t||u.brandSlow>t||u.daggerSlow>t||u.thrustUntil>t||u.mechSlow>t||u.hammerSlow>t||
  u.lapseSlow>t||u.timeSlow>t||u.coldUntil>t||u.shockUntil>t||u.bombSlow>t||u.grenadeSlow>t||u.mirrorUntil>t||
  u.vaultSlow>t||u.dryadSlow>t||u.slamSlow>t||u.slow>t||u.frostEnd>t||u.halberdSlow>t||u.chill>t||
  u.featherSlow>t||u.siegeSlow>t||u.sunSlow>t||u.vanguardSlow>t+1e-8
export function clearSlows(u,t=Infinity){
  let active=Number(campPenalty(u,t)>0)
  if(u.campSlow)u.campSlow=u.campStacks=0
  for(const key of slows){
    if(u[key]>t)active++
    u[key]=0
  }
  return active
}

export const windsDuration=consortYuActions.stats.winds.duration/1000
export function windsProtection(u,t){
  return {immune:t+windsDuration,indomitable:Math.max(u.indomitable||0,t+.25)}
}
export function protectingWinds(g,u){
  clearSlows(u)
  Object.assign(u,windsProtection(u,g.time))
  u.winds=u.immune
  u.nextBolt=g.time+consortYuActions.stats.nextBolt/1000
}
