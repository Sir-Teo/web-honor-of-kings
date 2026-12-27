// These two on-hit controls happen before the incoming damage is spent.
// Forecasts check eligibility only. The combat resolver owns the random roll.
export const canPetrify=(u,v,t)=>u.hero?.id===117&&v.kind!=='tower'&&v.kind!=='base'&&
  !(v.stoneUntil>t||v.indomitable>t)

export const slingBurst=(mark,max,hp)=>mark.base+mark.rate*(max-hp)

export function slingMark(u,v,t){
  const mark=v.dagger
  return mark&&mark.owner===u&&mark.life===u.life&&mark.until>t&&!mark.triggered?mark:null
}

export const iceArmorDuration=5,iceArmorCooldown=15
export const iceArmorGrant=(v,t,ready=v.iceReady)=>v.iceArmor&&!(ready>t) ? .1*v.max : 0
