import {advanceTime} from './match-clock.js'

export const counterDuration=3
export const reflectedDamage=(hpLoss,distance)=>hpLoss*.35*Math.max(.5,1-distance/20)

export function startCountersiege(g,u){
  u.counterUntil=advanceTime(g.time,counterDuration)
  u.counterSeenAt=g.concealed(u,1-u.team)?null:g.time
}

// A visible wearer always shows the spikes. Only show the time remaining
// to allies and to opponents with uninterrupted vision since activation.
export const counterWitnessed=(u,team)=>u.team===team||u.counterSeenAt!=null
