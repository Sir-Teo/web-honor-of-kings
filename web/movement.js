import {kaizerActions} from './assets/kaizer-actions.js'
import {garudaActions} from './assets/garuda-actions.js'
import {effectValue} from './effect-values.js'
import {inCombat,matchSecond} from './match-clock.js'
import {windBonus} from './boots.js'

// Calibrate the browser map to the mid wave's ~52-unit, 15-second
// march at 350 movement points. Heroes and soldiers share this scale.
export const movementScale=100
export const rangePoints=distance=>Math.round(distance*movementScale)

// A projectile can leave before its caster can move. Keep the exact
// deadline for steering even when a queued skill consumes the unlock.
export function finishDraw(u,t){
  const end=u.shotReady
  if(!end||t+1e-8<end)return false
  u.walkFrom=end
  if(u.busy===end&&end>t)u.busy=t
  u.shotReady=0
  return true
}

// Landing, releasing a shot and regaining control can share a tick.
// Only the time after the last lock ends is available for steering.
export function walkTime(u,t,dt){
  let start=u.walkFrom||0
  if(u.stun>start)start=u.stun
  if(u.moonUntil>start)start=u.moonUntil
  if(u.busy>start&&(u.hero.id===167&&u.action==='Spell3'||
    u.hero.id===105&&!u.tremor&&(u.action==='Spell2_Suit'||u.action==='Spell3_Suit')))start=u.busy
  return !start||start<=t-dt?dt:Math.max(0,t-start)
}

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
export const wingPassive=u=>u.hero?.id===110&&u.ranks?.[1]?effectValue(garudaActions.blessing.passive,u.ranks[1]-1)/10:0

// Loadouts and reports have no fight timer. Separate unconditional
// movement from the speed available after five seconds out of combat.
const {tempest}=kaizerActions
export const bladeSpeed=u=>u.hero?.id===193&&u.ranks?.[1]?effectValue(tempest.rested,u.ranks[1]-1)/10:0
export const bladeRested=(u,t)=>u.ranks[1]&&u.combatUntil<=t+1e-8
// The speed bonus applies on leaving combat. The first recovery pulse
// follows one full interval later. A hit resets the phase for both bars.
export function bladeRecovery(u,t,dt){
  if(!bladeRested(u,t))return 0
  const period=tempest.interval/1000
  const elapsed=t-u.combatUntil
  const pulses=matchSecond(elapsed/period)-Math.max(0,matchSecond((elapsed-dt)/period))
  return Math.max(0,pulses)*tempest.recoveryRate/10000
}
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
