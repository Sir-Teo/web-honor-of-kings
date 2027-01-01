import {heroSkillStats} from './assets/hero-skill-stats.js'

// Bonus speed is measured in percentage points on gear and in multiples
// of the base rate in combat. Keep raw gear stats for debuff calculations.
export const maxSpeedBonus=200
export const cappedRate=rate=>Math.min(1+maxSpeedBonus/100,rate)
// Base periods use the ordinary attack skill linked from each actor.
// Devara applies her melee modifier after attack speed.
export const attackInterval=(id,rate,replacement=false)=>{
  const row=heroSkillStats.attacks[id]
  return (replacement?row.replacementInterval:row.interval)/1000/cappedRate(rate)
}

// Subtracting map coordinates can put a target exactly 2.8 away at
// 2.8000000000000007. Only pad comparisons, never the HUD or route radius.
export const attackBoundary=reach=>reach+1e-10

// The outer radius extends an existing melee lock during windup.
export const meleeLockExtra=heroSkillStats.meleeLockExtra/1000

// Sample the weapon at windup. Swaps can expire during a queued tap,
// but consuming the hammer must not shorten the strike in flight.
const {117:{hammer},193:{armored}}=heroSkillStats.attacks
export function weaponReach(u,t,hammerReady=u.hammer>t){
  const id=u.hero.id
  if(id===117&&hammerReady)return hammer.reach/1000
  if(id===193&&u.armorUntil>t)return armored.reach/1000
  if(id===129&&u.rageEnd<=t)return u.hero.range
  return u.range
}

const curves=heroSkillStats.attributes
export const innateCrit=id=>curves[id].base.crit
export const baseCritDamage=id=>100+curves[id].base.critBonus
const maxCritDamage=250
export const criticalRate=u=>Math.min(100,(u.bonus?.crit||0)+innateCrit(u.hero.id))
export const criticalDamage=u=>Math.min(maxCritDamage,baseCritDamage(u.hero.id)+(u.bonus?.critDamage||0))
export const criticalMultiplier=u=>criticalDamage(u)/100

// Pure so a last-hit preview can advance a local copy over several hits.
export function criticalStep(u,target,charge=u.critCharge||0){
  if(target.kind==='tower'||target.kind==='base')return {critical:false,charge}
  charge+=criticalRate(u)
  return charge>=100?{critical:true,charge:charge-100}:{critical:false,charge}
}
