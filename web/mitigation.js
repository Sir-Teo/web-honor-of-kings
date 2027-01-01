import {riverActions} from './assets/river-actions.js'
import {captivatePenalty} from './daji.js'
import {arenaDefense} from './lu-bu.js'
import {purgePierce} from './magic-items.js'

// Defense in the Stats panel is target-side only. Penetration depends on
// the attacker and the damage source, so apply it when the hit arrives.
export function defense(u,t,magic){
  const key=magic?'resist':'armor'
  const shared=arenaDefense(u,t)+(u.wardEnd>t?u.ward:0)+(u.auraDefense||0)
  const total=(u.baseDefense?.[key]||0)+(u.bonus?.[key]||0)+shared-(magic?captivatePenalty(u,t):0)
  return Math.max(0,total)*(u.pitSunder>t?1-riverActions.sunder.reduction:1)
}

export function flatPierce(u,t,magic){
  if(magic)return (u.bonus?.magicPierce||0)+purgePierce(u,t)
  return u.bonus?.physicalPierce||0
}

export function percentPierce(u,t,magic,secondary=false){
  if(magic)return u.bonus?.penetration||0
  const halberd=u.hero?.id===123&&!secondary&&!(u.enchant>t)
  return Math.max(u.bonus?.pierce||0,halberd?35:0)
}

export function defenseMultiplier(u,v,t,magic,secondary){
  const remaining=Math.max(0,defense(v,t,magic)-flatPierce(u,t,magic))
  return 600/(600+remaining*(1-percentPierce(u,t,magic,secondary)/100))
}
