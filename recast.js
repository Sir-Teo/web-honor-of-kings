import {volleyRecovery} from './garuda-motion.js'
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
    case 110:{
      if(!u.volley||u.volley.left===0)return 0
      const start=u.volley.start+volleyRecovery
      if(t+1e-8<start||t>=u.volley.end)return 0
      return Math.min(1,(u.volley.end-t)/(u.volley.end-start))
    }
    default:return 0
  }
}
