// Bonus speed is measured in percentage points on gear and in multiples
// of the base rate in combat. Keep raw gear stats for debuff calculations.
export const maxSpeedBonus=200
export const cappedRate=rate=>Math.min(1+maxSpeedBonus/100,rate)
export const attackInterval=rate=>.76/cappedRate(rate)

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
