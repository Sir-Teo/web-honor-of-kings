import {impactTime} from './match-clock.js'

// These two on-hit controls happen before the incoming damage is spent.
// Forecasts check eligibility only. The combat resolver owns the random roll.
export const canPetrify=(u,v,t)=>u.hero?.id===117&&v.kind!=='tower'&&v.kind!=='base'&&
  !(v.stoneUntil>t||v.indomitable>t)

export const slingBurst=(mark,max,hp)=>mark.base+mark.rate*(max-hp)

// A mark bursts before movement and queued skills, including on the
// same tick. Farm damage uses power directly. Hero projections price
// missing HP again after any intervening hit.
export function slingExpiry(g,u,v,until){
  const mark=v.dagger
  if(!mark||mark.owner!==u||!mark.base||mark.until>until||v.teleportGuards||g.practice?.guard.has(v))return
  const at=impactTime(g.time,mark.until-g.time)
  if(v.invulnerable>at||v.immune>at)return
  return {u,at,slot:1,source:mark,power:slingBurst(mark,v.max,v.hp),dagger:mark,requiresContact:true}
}

export function slingMark(u,v,t){
  const mark=v.dagger
  return mark&&mark.owner===u&&mark.life===u.life&&mark.until>t&&!mark.triggered?mark:null
}

export const iceArmorDuration=5,iceArmorCooldown=15
export const iceArmorGrant=(v,t,ready=v.iceReady)=>v.iceArmor&&!(ready>t) ? .1*v.max : 0

// Only the shields already on the bar can be shaded as lost. Storm,
// Redemption, light and fury shields are spent before fresh Ice Armor.
export function visibleIceAbsorption(target,t,grant,damage,absorbed){
  const before=(target.stormUntil>t?target.stormShield:0)+(target.rescueUntil>t?target.rescue:0)+
    (target.lightUntil>t?target.lightShield:0)+(target.bloodUntil>t?target.furyShield:0)
  return Math.max(0,absorbed-Math.min(grant,Math.max(0,damage-before)))
}
