import {advanceSupport,leapPoint} from './wukong.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {dianPoint} from './dian-motion.js'
import {sweepPoint} from './dash-sweep.js'
import {hammerPoint} from './wuyan.js'
import {open} from './nav.js'

export const skillMotion=(v,t)=>v.leap||v.hammerDash||v.sweepDash||v.dianMotion||v.star?.returnAt>t

// Basic swings and Arthur's skills check after dashes and before
// walking. The airborne part of a vault moves in the walking pass.
export function meleeRoute(g,v,observer=g.player){
  if(skillMotion(v,g.time))return supportDash(g,v,observer.team,observer)
}

// Movement committed before both roaming and songs. Neither a future
// walking order nor a target's next decision belongs in this forecast.
export function supportDash(g,h,viewer,observer,afterWalk=false){
  if(h.hammerDash){
    const t=g.time
    return h.stun>impactTime(t,0)?()=>h:at=>hammerPoint(h,t,at-t)
  }
  const star=h.star
  if(star?.hit)return at=>star.preview(star,at)
  const d=h.dianMotion
  if(d){
    // Fury is committed. A stun cancels only the charging cleave.
    if(d.cleaveTarget&&h.stun>impactTime(g.time,0)){
      const stop=open(h.x,h.y)?h:d.safe??d.start
      return ()=>stop
    }
    return at=>dianPoint(d,at)
  }
  const sweep=h.sweepDash
  if(sweep){
    if(sweep.life!==h.life||h.action!==sweep.action||h.stun>impactTime(g.time,0))return ()=>h
    // A hostile approach can only use blockers visible to the observer.
    if(sweep.intercept){
      if(sweep.kind!=='advance'||viewer!==h.team&&observer?.team!==viewer)return ()=>h
      return advanceSupport(g,h,afterWalk,observer??h)
    }
    return at=>sweepPoint(sweep,at)
  }
  if(h.leap){
    const leap=h.leap
    if(leap.life!==h.life||h.recall||h.stun>impactTime(g.time,0))return ()=>h
    return at=>leapPoint(leap,afterWalk?at:advanceTime(at,-1/tickRate))
  }
}
