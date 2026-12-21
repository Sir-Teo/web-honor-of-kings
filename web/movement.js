import {inCombat} from './match-clock.js'
import {windBonus} from './boots.js'

// Calibrate the browser map to the mid wave's ~52-unit, 15-second
// march at 350 movement points. Heroes and soldiers share this scale.
export const movementScale=100
export const rangePoints=distance=>Math.round(distance*movementScale)

// Apply the speed brackets once, after boosts and slows. Input and output
// are movement points, so rounding the stats panel cannot change travel.
export function movementPoints(raw){
  if(raw<250)return 125+.5*Math.max(0,raw)
  if(raw<=500)return raw
  if(raw<=575)return 500+.8*(raw-500)
  return Math.min(800,560+.5*(raw-575))
}

export const sprintSpeed=(u,t)=>u.sprintUntil>t+1e-8?(inCombat(u,t)?.3:.5):0

// Learned movement that remains active in combat even with no buffs.
export const wingPassive=u=>u.hero?.id===110&&u.ranks?.[1]?10+5*u.ranks[1]:0

// Loadouts and reports have no fight timer. Separate unconditional
// movement from the speed available after five seconds out of combat.
export const bladeSpeed=u=>u.hero?.id===193&&u.ranks?.[1]?8+2*u.ranks[1]:0
export const bladeRested=(u,t)=>u.ranks[1]&&u.combatUntil<=t+1e-8
export const restedBonus=u=>bladeSpeed(u)+windBonus(u)
export function restedMovePoints(u){
  return heroWalkSpeed(u,wingPassive(u)+restedBonus(u),0,1)*movementScale
}

export function buildMovePoints(u,boost=0){
  return heroWalkSpeed(u,wingPassive(u),boost,1)*movementScale
}

export function heroWalkSpeed(u,flat,boost,slow){
  // Equipment stores permanent percentage bonuses in u.speed for the
  // loadout panel. Recover the flat subtotal before adding temporary ones.
  const permanent=1+(u.bonus?.swift||0)/100
  const points=u.speed*movementScale/permanent+flat
  return movementPoints(points*(permanent+boost)*slow)/movementScale
}

// A short prediction uses the same heading as the proposed step. In
// particular, Gao Changgong only gets his pursuit bonus facing a foe.
export function speedToward(g,u,point,away=false,t=g.time){
  const x=point.x-u.x,y=point.y-u.y,d=Math.hypot(x,y)
  if(!d)return g.walkSpeed(u,u.face,t)
  const scale=(away?-1:1)/d
  return g.walkSpeed(u,{x:x*scale,y:y*scale},t)
}
