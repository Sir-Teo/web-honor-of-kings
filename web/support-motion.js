import {advanceSupport,leapPoint} from './wukong.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {dianPoint} from './dian-motion.js'
import {sweepPoint} from './dash-sweep.js'
import {open} from './nav.js'

// Movement committed before both roaming and songs. Neither a future
// walking order nor a target's next decision belongs in this forecast.
export function supportDash(g,h,viewer){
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
    // Only the rider's own team can use its vision of future blockers.
    if(sweep.intercept)return sweep.kind==='advance'&&viewer===h.team?advanceSupport(g,h):()=>h
    return at=>sweepPoint(sweep,at)
  }
  if(h.leap){
    const leap=h.leap
    if(leap.life!==h.life||h.recall||h.stun>impactTime(g.time,0))return ()=>h
    return at=>leapPoint(leap,advanceTime(at,-1/tickRate))
  }
}
