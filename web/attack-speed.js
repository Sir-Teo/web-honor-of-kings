import {advanceTime,tickRate} from './match-clock.js'
import {gaoActions} from './assets/gao-actions.js'
import {consortYuActions} from './assets/consort-yu-actions.js'
import {effectRate} from './effect-values.js'
import {attackSlow} from './defense-items.js'
import {frostAttackPenalty,iciclesReady} from './zhaojun.js'
import {tempestBonus} from './item-effects.js'
import {bladeSpeed,curtainSpeed} from './weapons.js'
import {stacks} from './hou-yi.js'
import {spearCount} from './ying.js'
import {spiritSpeed} from './lian-po.js'
import {barrageReady,strafeDuration} from './luban-chain.js'
import {attackInterval,cappedRate} from './attack-limits.js'
export {attackInterval}

// Sample the stage before windup consumes a charge or resets the chain.
// Match and Pause must agree even on the tick a replacement expires.
export function liveAttackInterval(u,t,rate){
  const id=u.hero.id
  if(id===112&&barrageReady(u,t))return strafeDuration(rate)
  const replacement=(id===152&&iciclesReady(u,t))||(id===129&&u.empowered>t)
  return attackInterval(id,rate,replacement)
}

export const windSpeed=rank=>effectRate(consortYuActions.stats.windSpeed,rank-1)
const shadowRate=(u,row)=>(row.base+row.increase*(u.level-1)/row.levels)/10000
export const chaseBonus=u=>shadowRate(u,gaoActions.stealth.move)
export const shadowAttackSpeed=u=>shadowRate(u,gaoActions.stealth.attack)
export const bowSpeed=u=>.02+.02*(u.level-1)/14

// A cooldown reset cannot overlap a channel's outstanding launches.
// Movement can still cancel them and expose the remaining cooldown.
export function nextBasicAt(u){
  const m=u.swingMotion
  return m?.strafe!=null&&m.pulse<2?Math.max(u.next,m.contact):u.next
}

// A deadline on the thirtieth tick can be a fraction above the sum
// of thirty deltas. Apply the same tolerance for taps, holds and bots.
export const attackBuffer=.15
// A press made between ticks is sampled on the next simulation step.
// The meter, direct target taps and button presses share that boundary.
export const attackTapWindow=1/tickRate+attackBuffer
// Both spins allow steering and other skills, so their full duration
// cannot be a general action lock. Overcharge can still slam mid-spin.
function attackSpin(u,due){
  if(u.hurricane)return u.hurricane
  if(u.mechSpin&&!(u.slam>due+1e-8))return u.mechSpin
}
export function basicDeadline(u){
  const due=Math.max(nextBasicAt(u),u.busy??0)
  const spin=attackSpin(u,due)
  return spin?.end>due?spin.end:due
}
export const basicReady=(u,t)=>t+1e-8>=basicDeadline(u)

// Use the spell's actual start only while it holds the next attack
// longer than the existing swing. Instant buffs leave both clocks alone.
export function skillRecoveryStart(u,t){
  const due=nextBasicAt(u),lock=Math.max(due,u.busy??0),spin=attackSpin(u,lock)
  if(spin?.end>t+1e-8&&spin.end>=lock)return spin.start
  if(u.skillRecoveryAt!=null&&u.busy>t+1e-8&&u.busy>=due)return u.skillRecoveryAt
}

// A ready strike can use the current tick. During recovery, the boost
// must last through the first playable tick at or after the deadline.
function firstSwing(u,t,dt){
  const steps=Math.max(0,Math.ceil((basicDeadline(u)-t-1e-8)/dt))
  return advanceTime(t,steps*dt)
}
export const empoweredSwing=(u,t,dt=1/tickRate)=>u.empowered>firstSwing(u,t,dt)
export const spearAtWindup=(u,t,dt=1/tickRate)=>spearCount(u,firstSwing(u,t,dt))

// A movement lock can skip the entire input step. Some dashes instead
// let a press queue during recovery but block the swing until they end.
export function actionBlocked(g,u,t){
  return u.lightningDash||u.dianMotion||u.excalibur||u.sweepDash?.attackPose||u.tempestDash||u.staffDash||u.strike||u.mechJump||
    u.quake||u.hammerDash||u.halberd||u.vault||u.oak||u.shotReady>t||u.tremor||u.magma||
    t<u.beam||u.star?.returnAt>t||g.portal.channel?.u===u
}
// Timed spins use basicReady. Never offer a slam that expires on
// the input tick, or promise a release for a spin with no known end.
export function spinBlocked(u,t){
  const spin=attackSpin(u,t)
  return !!spin&&(!spin.end||spin===u.mechSpin&&!!u.slam&&spin.end>t)
}
export function swingBlocked(u,t){
  return u.teleport||spinBlocked(u,t)||u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||
    u.sweepDash||u.tempestDash||u.staffDash||u.strike||u.mechJump||u.claw||u.hammerDash||u.quake||u.halberd
}

// Cold Steel and Frost Shock share the stronger penalty. Chill fades
// independently. Sample both at windup so neither can retime a flying shot.
export const attackPenalty=(u,t)=>attackSlow(u,t)+frostAttackPenalty(u,t)

// Debuffs subtract percentage points. Only the part of the resulting
// bonus below zero is halved. Apply the upper limit after reductions.
function effectiveRate(u,t,extra){
  const net=extra-attackPenalty(u,t)
  return cappedRate(1+(net<0?net/2:net))
}

function bonus(u,t){
  return ((u.baseSpeed||0)+(u.bonus?.speed||0)+(u.auraSpeed||0))/100+
    tempestBonus(u,t)+bladeSpeed(u,t)+curtainSpeed(u,t)+(u.stormStrike>t?.2:0)
}

export function yuSpeed(u,t){
  const rank=u.ranks[1]
  const winds=rank?windSpeed(rank)*(u.winds>t?2:1):0
  return effectiveRate(u,t,bonus(u,t)+winds+(u.vaultSpeed>t?u.vaultBoost:0))-1
}

// Relative to the hero's base interval. Share this with the Stats panel and
// Ying’s contact frames, before the attack consumes any passive stacks.
export function attackRate(u,t){
  const id=u.hero.id
  if(id===174)return 1+yuSpeed(u,t)
  let extra=bonus(u,t)
  if(id===169)extra+=stacks(u,t)*bowSpeed(u)
  if(id===153&&(u.shadowSpeed>t||u.hiddenUntil>t))extra+=shadowAttackSpeed(u)
  if(u.outburst>t)extra+=2*u.intensity
  if(u.brand>t)extra+=u.brandRate
  const rate=effectiveRate(u,t,extra+spiritSpeed(u))
  // Spear Will converts half the effective change in attack speed.
  return id===538&&spearCount(u,t)?1+(rate-1)/2:rate
}

// Each second inside the fortification window advances two seconds of
// normal cooldown. A shot straddling expiry finishes at normal speed.
function fortifiedDelay(work,remaining){
  return work-Math.min(work/2,remaining)
}
export function fortifyStructure(d,t,duration){
  const left=d.fortifiedUntil>t?d.fortifiedUntil-t:0
  if(!left)d.fortifiedAt=t
  if(d.next>t){
    const delay=d.next-t
    const work=delay+Math.min(left,delay)
    d.next=advanceTime(t,fortifiedDelay(work,left+duration))
  }
  d.fortifiedUntil=advanceTime(left?d.fortifiedUntil:t,duration)
  d.invulnerable=Math.max(d.invulnerable||0,d.fortifiedUntil)
}
export function unitAttackInterval(u,t){
  // Minions, structures and monsters do not use hero stat protection.
  const rate=(1-attackSlow(u,t))*(1-frostAttackPenalty(u,t))
  const work=u.interval/rate*(u.frenzy>t?.65:1)
  return u.fortifiedUntil>t?fortifiedDelay(work,u.fortifiedUntil-t):work
}

// Heroes, minions, monsters and defenses check attacks at 30 Hz. Preserve only the fraction
// lost waiting for the first eligible tick, never time spent idle or locked.
const cadence=new WeakMap()
function attackDeadline(g,u,v,interval){
  const previous=cadence.get(u)
  const repeating=v&&previous?.target===v&&previous.life===u.life&&previous.targetLife===v.life&&
    u.next===previous.due&&u.busy<=u.next&&u.next>g.tickStart+1e-8&&g.time-u.next<=1/30+1e-8
  return (repeating?u.next:g.time)+interval
}
export function nextAttackAt(g,u,v,interval){
  const due=attackDeadline(g,u,v,interval)
  cadence.set(u,{target:v,life:u.life,targetLife:v?.life,due})
  return due
}
