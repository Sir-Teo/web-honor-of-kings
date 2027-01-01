import {campActions} from './assets/camp-actions.js'
import {advanceTime,impactTime} from './match-clock.js'
import {controlDuration} from './boots.js'

// Power of the Red Golem. A second strike renews the slow and adds one
// stack. Repeated hits keep one burn timer, even inside a multi-hit attack.
const rule=campActions.behavior.buffs.crimson
export const slowPerStack=rule.slow/10000,slowStacks=rule.stacks
export const burnPeriod=rule.monster.period/1000,burnDuration=rule.monster.duration/1000
export function crimsonDamage(level,monster=false){
  const {base,growth}=monster?rule.monster:rule.hero
  return base+growth*(level-1)
}
export const crimsonSlow=u=>slowPerStack*u.chillStacks

export function crimsonHit(u,v,t){
  if(!(u.crimson>t+1e-8)||!v.hp||v.returning||v.kind==='tower'||v.kind==='base')return
  if(!(v.indomitable>t)){
    v.chillStacks=v.chill>t+1e-8?Math.min(slowStacks,(v.chillStacks||1)+1):1
    v.chill=advanceTime(t,rule.duration/1000*controlDuration(v,t))
  }
  const burn=v.burn,delay=(v.buff?rule.monster:rule.hero).cooldown/1000
  if(burn?.owner===u&&burn.applied+delay>t+1e-8)return
  // The jungle guide gives both targets the monster row's pulse schedule.
  v.burn={owner:u,applied:t,next:burn?.next??advanceTime(t,burnPeriod),left:burnDuration/burnPeriod}
}

// The burn is already attached. It needs neither a target lock nor
// sight of its owner, and physical immunity cannot stop the pulse.
export function crimsonPulse(h,t,until){
  const burn=h.burn
  if(!burn?.left||burn.owner.retired||burn.next>until+1e-8)return
  const at=impactTime(t,burn.next-t)
  if(h.invulnerable>at||at>until+1e-8)return
  return {at,u:burn.owner,source:burn,power:crimsonDamage(burn.owner.level,!!h.buff),pure:true,crimson:true}
}

export function burnTick(g,v){
  const b=v.burn
  while(b&&v.burn===b&&b.next<=g.time+1e-8){
    b.next=advanceTime(b.next,burnPeriod)
    if(!--b.left)v.burn=null
    g.hurt(b.owner,v,crimsonDamage(b.owner.level,!!v.buff),false,true,false,'Crimson buff')
  }
}
