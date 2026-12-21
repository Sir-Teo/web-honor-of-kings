import {beamRemaining} from './beam.js'
import {starburn} from './starburn.js'

// Fraction of the current follow-up that remains, measured in match time.
export function recastFraction(u,t){
  const remaining=(start,end)=>t>=start&&t<end?(end-t)/(end-start):0
  switch(u.hero.id){
    case 538:{
      const s=u.star
      if(!s)return 0
      // Returning to the origin replaces Spin with a fresh Sweep window.
      return t<s.returnAt?remaining(s.start+starburn.recast,s.returnAt):remaining(s.returnAt,s.until)
    }
    case 142:return beamRemaining(u,t)
    case 110:return u.volley?remaining(u.volley.start+.35,u.volley.end):0
    default:return 0
  }
}
