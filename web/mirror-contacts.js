import {advanceTime,tickRate} from './match-clock.js'
import {mirrorInterval,mirrorRange,mirrorDamage} from './roaming.js'
import {pulseRoute} from './river-motion.js'
import {enemyDistance} from './targeting.js'
import {inSight} from './vision.js'

// Forecast only visible fields, using a private copy of the current
// recipient's hit flag. A Flash landing replaces the pre-walk position.
export function mirrorContacts(g,u,h,until,add,landing){
  const wave=u.mirror
  if(!wave||!u.hp||u.retired||u.life!==wave.life||u.team===h.team||h.teleportGuards||
     g.practice?.guard.has(h)||g.concealed(u,h.team,undefined,h)||!inSight(g,u,h.team,h))return
  const source=pulseRoute(g,u),target=pulseRoute(g,h,landing&&(()=>landing))
  let next=wave.next,touched=wave.touched.has(h)
  for(let tick=1;;tick++){
    const at=advanceTime(g.time,tick/tickRate)
    if(at>=wave.end||at>until+1e-8||source.returned(at)||target.returned(at))return
    if(at>=next){
      next=advanceTime(next,mirrorInterval)
      touched=false
    }
    if(touched||h.invulnerable>at)continue
    const p=target.targetAt(at),center=source.targetAt(at)
    if(!p||!center||enemyDistance(u,h,center,mirrorRange,at,p)<0)continue
    if(!add)return at
    add({u,at,source:wave,item:'Mirror Domain',mirror:true,magic:true,secondary:true,beforeHammer:true,
      attackPoint:{x:center.x,y:center.y},power:mirrorDamage(h.hp)})
    touched=true
    source.contact(at)
    target.contact(at)
  }
}
