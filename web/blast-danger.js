import {fork} from './unit.js'
import {halberdPoint} from './lu-bu.js'
import {windContact} from './qiao-timing.js'
import {dist} from './kits.js'
import {controlLock} from './control.js'
import {tickRate,impactTime,impactCountdown} from './match-clock.js'
import {recallTick,shroudGuardEnd} from './wukong.js'
import {skillThreats} from './skill-threats.js'
import {groundPulse,visibleField,fieldContact} from './pulse-fields.js'
import {visibleWarning} from './vision.js'
import {leapZone,guidedBlast,insideBlast,steeringPath} from './ground-steering.js'
export {guidedBlast}

// A detached circle stays committed even after the caster leaves sight.
// Check each one where the hero would be at that particular impact.
export function blastProtected(g,u,zone,at,point=u,walk){
  if(zone.kind==='slam'&&u.immune>at)return true
  if(zone.kind==='landing'&&u.indomitable>at)return true
  // Physical immunity alone leaves the slow, and a grenade also reveals.
  if(zone.kind==='air'&&u.immune>at&&u.indomitable>at)return true
  if(!(u.shroud>g.time))return false
  let first=Infinity
  const canBlock=t=>t<at&&u.shroud>t&&halberdPoint(u,t)&&!(u.invulnerable>t||u.untargetableUntil>t)
  for(const other of g.warnings){
    if(other===zone||!guidedBlast(other)||other.team===u.team||other.at<=g.time+1e-8||
       !visibleWarning(g,other,u))continue
    if(other.strike?.life!=null&&other.strike.life!==other.strike.u.life)continue
    if(other.kind==='breeze'){
      if(!other.strike)continue
      const t=windContact(g.time,other,u,walk||(()=>point))
      if(t!=null&&canBlock(t))first=Math.min(first,t)
    }else{
      const t=impactTime(g.time,other.at-g.time)
      if(canBlock(t)&&insideBlast(other,walk?walk(t):point))first=Math.min(first,t)
    }
  }
  // Only the ring needs to be visible. Use its scan clock without
  // consulting a hidden caster's damage or changing the hero's visits.
  for(const f of g.pulseFields){
    if(!groundPulse(f)||!visibleField(g,u,f))continue
    const t=fieldContact(u,f,0,walk||(()=>point),at)
    if(t!=null&&canBlock(t))first=Math.min(first,t)
  }
  // Committed skills can consume the same single block. Keep real target
  // identity for locked hits. Recheck ground strikes at a Flash landing.
  const target=t=>{
    const p=walk?walk(t):point
    return p===u?u:Object.assign(fork(u),{x:p.x,y:p.y})
  }
  skillThreats(g,u,hit=>{
    // Stationary contacts for these rings would double count a pulse
    // the player is already moving out of.
    if(hit.source&&groundPulse(hit.source))return
    if(!hit.spell||!canBlock(hit.at)||hit.requiresContact&&!hit.pure&&u.immune>hit.at)return
    first=Math.min(first,hit.at)
  },target)
  return first===Infinity?u.shroud>at:shroudGuardEnd(first)>at
}

export function sunTier(zone,p){
  if(zone.kind==='slam')return !insideBlast(zone,p)?'Clear':Math.hypot(zone.x-p.x,zone.y-p.y)>zone.inner?'Rim':'Center'
  const d=dist(zone,p)
  return d>zone.radius?'Clear':d>zone.inner?'Rim':'Center'
}

// A held Flash cannot release until control ends. These strikes land before
// input on the impact tick, so the previous tick is the last chance.
export const flashTooLate=(u,{zone,at})=>
  (leapZone(zone)||zone.swing||zone.kind==='slam'||zone.kind==='judgment'||zone.kind==='timeLapse')&&!!controlLock(u,at-1/tickRate,'common')

export function blastLabel(u,{zone,route,exit,name,entering,at,cleansed},flash){
  if(zone.kind!=='afterglow'&&zone.kind!=='slam'){
    if(zone.kind==='timeLapse')name='Lapse blast'
    if(flash)return zone.kind==='dread'?name:'Here · '+name
    if(entering)return name+' · Entering'
    if(route&&!insideBlast(zone,route))return name+' · Moving clear'
    if(zone.kind==='timeLapse'||zone.kind==='dread')return name
    if(zone.kind==='judgment')return name+(u.indomitable>at?' · Damage':' · Knockback')
    if(zone.kind==='prison')return name+(cleansed||u.indomitable>at?' · Damage':' · Freeze')
    if(zone.kind==='landing')return name+' · Launch'
    if(zone.swing)return name+' · True damage'
    if(zone.kind==='breeze')return name+(u.indomitable>at?' · Damage':' · Launch')
    if(u.immune>at)return name+(zone.kind==='grenade'?' · Reveal':' · Slow')
    return name
  }
  const here=sunTier(zone,u)
  if(flash)return 'Here · '+name+' '+here.toLowerCase()
  if(route){
    const next=sunTier(zone,route)
    if(here==='Clear')return name+' · Entering '+next.toLowerCase()
    if(next!==here)return name+' · '+here+' → '+next
  }
  return name+' · '+(exit?.partial?'Leave center':here)
}

export function blastLanding(g,point,{zone,at,name}){
  const u=g.player
  const ride=u.nimbus&&steeringPath(g,u),origin=ride?ride(at):u,recall=recallTick(u,g.time)
  const exposed=insideBlast(zone,origin)&&!(recall&&recall<at-1e-8)&&!blastProtected(g,u,zone,at,origin,ride)
  const clock=exposed?'':' · '+impactCountdown(at,g.time)
  if(zone.kind!=='afterglow'&&zone.kind!=='slam')return {clear:false,label:'In '+name+clock}
  const here=sunTier(zone,origin),tier=sunTier(zone,point)
  const partial=exposed&&here==='Center'&&tier==='Rim'
  const label=name+' · '+(partial&&zone.kind==='slam'?'Outer hit':tier)+clock
  return partial?{clear:false,partial:true,label}:{clear:false,label}
}
