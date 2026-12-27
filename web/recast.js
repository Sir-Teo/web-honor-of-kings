import {volleyRecovery,volleyRelease,volleyCount} from './garuda-motion.js'
import {beamRemaining,beamDuration,beamCancel} from './beam.js'
import {starburn,starMode} from './ying-timing.js'

// During the opening animation the next press will become a free
// follow-up. Resetting cooldowns in Practice cannot skip that windup.
export function recastOpening(u,i,t){
  if(i!==2)return
  let at
  switch(u.hero.id){
    case 538:if(u.star)at=u.star.start+starburn.windup;break
    case 142:if(u.beam>t)at=u.beam-(beamDuration-beamCancel);break
    case 110:if(u.volley?.left)at=u.volley.start+volleyRecovery;break
  }
  if(at>t+1e-8)return at
}

// The final forward arrow leaves before the wing animation ends.
// Only a volley with ammunition can be converted into a Burst.
export function burstDeadline(volley){
  return Math.min(volley.end,volley.start+volleyRelease(volleyCount-1))
}

// Fraction of the current follow-up that remains, measured in match time.
export function recastFraction(u,t){
  switch(u.hero.id){
    case 538:{
      const s=u.star,mode=starMode(s,t)
      if(!mode)return 0
      const swap=s.start+starburn.back
      const begin=mode==='circle'?s.start+starburn.windup:swap
      const end=mode==='circle'?swap:s.until
      return Math.min(1,(end-t)/(end-begin))
    }
    case 142:return beamRemaining(u,t)
    case 110:{
      if(!u.volley||u.volley.left===0)return 0
      const start=u.volley.start+volleyRecovery
      const end=burstDeadline(u.volley)
      if(t+1e-8<start||t+1e-8>=end)return 0
      return Math.min(1,(end-t)/(end-start))
    }
    default:return 0
  }
}

// The input buffer must remember which action was released. Spin and
// Sweep are both free, but have different origins and targeting rules.
export function recastMode(u,i,t){
  const id=u.hero.id
  // The six segments reserve the same skill through movement locks.
  // Match.cast still requires recovery before spending them.
  if(id===537&&i<2&&u.ranks[i]&&u.cd[i]>t&&u.resolve===6)return 'free'
  if(i!==2)return
  if(id===538)return starMode(u.star,t)
  if(id===142&&beamRemaining(u,t)>0)return 'stop'
  if(id===110&&recastFraction(u,t)>0)return 'burst'
}
