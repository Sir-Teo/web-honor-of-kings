import {preDashPoint,projectilePoint} from './kaizer.js'
import {supportDash} from './support-motion.js'
import {riverMotion} from './river-motion.js'
import {advanceTime,tickRate} from './match-clock.js'

export const strikeDash=e=>!!(e.hammerDash||e.tempestDash||e.lightningDash?.end||e.chargeDash?.to||e.staffDash?.to)

// Ram and Thunderblaze scan inside the hero movement loop. A later
// target has completed only the previous tick when the strip reaches it.
export function orderedStrikePoint(g,u,e,at){
  // Storm and Stress slides after every hero has finished this pass.
  return strikeDashPoint(g,e,at,e.hammerDash||strikeDash(e)&&g.heroes.indexOf(e)>g.heroes.indexOf(u))
}

// Starburn resolves before charge, staff, Thunderblaze and Tempest.
// Most other hits resolve after Wuyan slides and before the walk. Never use a
// player's held joystick after landing when a bot aims at that player.
export function strikeDashPoint(g,e,at,early=false){
  if(e.tempestDash||!strikeDash(e))return (early?preDashPoint:projectilePoint)(g,e,at)
  if(early){
    at=advanceTime(at,-1/tickRate)
    if(at<=g.time)return e
  }
  if(e.hammerDash)return at<=g.time?e:supportDash(g,e)(at)
  const route=riverMotion(g,e)
  if(!route)return e
  return at+1e-8>=route.end?route.to:route.point(at)
}
