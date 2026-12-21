// Bonus speed is measured in percentage points on gear and in multiples
// of the base rate in combat. Keep raw gear stats for debuff calculations.
export const maxSpeedBonus=200
export const cappedRate=rate=>Math.min(1+maxSpeedBonus/100,rate)
// Basic-attack periods in seconds before growth, gear and combat buffs.
// The one-second fighter/tank standard is also the fallback for heroes
// without a confirmed interval. Devara applies her melee modifier later.
export const baseInterval=id=>id===169?.95:id===152?.8:1
export const attackInterval=(id,rate)=>baseInterval(id)/cappedRate(rate)

export const innateCrit=id=>id===167?20:0
export const baseCritDamage=id=>id===167?150:200
export const maxCritDamage=250
export const criticalRate=u=>Math.min(100,(u.bonus?.crit||0)+innateCrit(u.hero.id))
export const criticalMultiplier=u=>Math.min(maxCritDamage,baseCritDamage(u.hero.id)+(u.bonus?.critDamage||0))/100

// Pure so a last-hit preview can advance a local copy over several hits.
export function criticalStep(u,target,charge=u.critCharge||0){
  if(target.kind==='tower'||target.kind==='base')return {critical:false,charge}
  charge+=criticalRate(u)
  return charge>=100?{critical:true,charge:charge-100}:{critical:false,charge}
}
