import {advanceTime,tickRate} from './match-clock.js'
import {inSight} from './vision.js'
import {coversStrike} from './strike-shapes.js'
import {sweepPoint,sweepStrip} from './dash-sweep.js'
import {chase,cloudStrips} from './ying-timing.js'
import {ramPower} from './lian-po.js'
import {dashDuration,dashTravel,thunderPoint} from './devara-motion.js'
import {thunderBox} from './devara.js'

// Forecast only released, visible moves. Cloudchaser's slash outlives
// its movement, but retains the dash's one-hit history and original aim.
export function dashPath(g,u,h){
  const cloud=u.cloudStrike,thunder=u.lightningDash
  const d=cloud||thunder||(u.hero?.id===105&&u.sweepDash)
  if(!d||!u.hp||u.team===h.team||u.retired||d.seen.has(h))return
  if(!thunder&&(d.life!==u.life||(d===u.sweepDash?d.action!==u.action:u.walkFrom!==d.end)))return
  if(g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  const frames=[],t=g.time
  const start=thunder?d.at:d.wave.start
  const end=cloud?start+chase.active:thunder?start+dashDuration:d.end
  let from=thunder?Math.hypot(u.x-d.start.x,u.y-d.start.y):cloud?d.previous:d.wave.end
  for(let n=1;n<=Math.ceil((end-t)*tickRate-1e-8);n++){
    const at=advanceTime(t,n/tickRate)
    if(u.stun>at||cloud&&at>=end-1e-8)break
    const age=at-start
    if(thunder){
      const [back,front,width]=thunderBox,to=dashTravel(d.length,age)
      const point=thunderPoint(d.start,d.end,d.length,age,{})
      frames.push({at,n,point,origin:d.start,v:d.dir,lo:from+back,hi:to+front,width})
      from=to
    }else if(cloud){
      const next=d===u.sweepDash?sweepPoint(d,at):d.wave.end
      const {travel,trail,slash}=cloudStrips(d,from,next,age)
      if(trail)frames.push({at,n,point:next,...trail})
      if(slash)frames.push({at,n,point:next,...slash})
      from=travel
    }else{
      const next=sweepPoint(d,at)
      if(next===d.wave.p)continue
      frames.push({at,n,point:next,...sweepStrip(d,from,next)})
      from=next
    }
  }
  if(!frames.length)return
  const slot=cloud?1:0,stun=u.hero.id===105
  return {u,slot,stun,magic:!!thunder,power:stun?ramPower(d.base,u,h):d.power,
    source:d,frames,name:u.hero.skills[slot][0]}
}

// An untargetable body can still enter a later box. Immunity and spell
// shields instead consume the contact, even when no damage gets through.
export function dashContact(path,h,point=h){
  for(const f of path.frames)
    if(!(h.untargetableUntil>f.at)&&coversStrike(f,f.origin,f.v,point))return f
}
