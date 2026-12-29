import {chargePoint,excaliburLanding,swordProgress,tracksExcalibur,whirlDamage} from './arthur.js'
import {impactTime} from './match-clock.js'
import {targetable} from './targeting.js'
import {dist} from './kits.js'
import {shroudGuardEnd} from './wukong.js'

// A charge commits to its endpoint. Excalibur can still follow its
// chosen hero, including a Flash, until it loses sight of that target.
function movement(g,u,h,point){
  const next=impactTime(g.time,0)
  if(u.stun>next)return
  const dash=u.chargeDash,leap=u.excalibur
  if(!dash&&!leap)return
  const body=v=>v===h&&point!==h?Object.assign(Object.create(h),{x:point.x,y:point.y}):v
  if(dash){
    const s=dash.shot
    if(s&&(s.done||s.sourceLife!==u.life||!targetable(s.v,next,s.life)||g.concealed(body(s.v),u.team)))return
    return at=>chargePoint(dash,at)
  }
  const target=body(leap.target)
  const track=!g.concealed(leap.target,h.team)&&tracksExcalibur(g,u,target,next)
  const center=track?target:leap.center
  return at=>excaliburLanding(leap.from,center,swordProgress(at-leap.start))
}

export function whirlOrigin(g,u,at){
  return movement(g,u,u,u)?.(at)??u
}

// The mark is a second, magic hit. It can pass through Winds, but
// Shroud blocks the skill before it can trigger either damage event.
export function whirlHits({u,spin,center,at,power,marked},h,add){
  const contact={at,u,source:spin,attackPoint:center}
  add({...contact,slot:1,power,spell:true})
  if(marked)add({...contact,magic:true,power:.01*h.max,secondary:true})
}

// A missed scan never spends a visit. Invulnerability delays contact,
// while physical immunity and Shroud spend the full repeat interval.
// A strike preview may supply the caster and victim paths separately.
// Read each at scan time, including skipped scans before the first hit.
export function whirlContacts(g,u,h,point=h,horizon=Infinity,origin=u,path){
  const move=path?.centerAt??(origin===u&&movement(g,u,h,point))
  const frames=[],pending=[]
  function schedule(spin,i){
    if(i*spin.scan>=spin.duration)return
    const at=impactTime(g.time,spin.start+i*spin.scan-g.time)
    if(at<=g.time+horizon+1e-8)pending.push({spin,i,at})
  }
  for(const spin of u.whirls){
    if(spin.life!==u.life||!move&&(!path||path.fixed)&&dist(origin,point)>spin.radius)continue
    const last=spin.visits.get(h)
    schedule(spin,last?.life===h.life?Math.max(spin.next,last.next):spin.next)
  }
  // A Shroud triggered by one cast can delay another overlapping
  // cast without spending its visit. Resolve scans in tick order.
  let guard=0
  while(pending.length){
    if(pending.length>1)pending.sort((a,b)=>a.at-b.at)
    const {spin,i,at}=pending.shift()
    if(path?.returned?.(at))break
    const center=move?move(at):origin,target=path?path.targetAt(at):point
    if(guard>at||h.untargetableUntil>at||h.invulnerable>at||!target||dist(center,target)>spin.radius){
      schedule(spin,i+1)
      continue
    }
    const marked=h.holyMark?.owner===u&&h.holyMark.until>at
    if(!guard&&h.shroud>at)guard=shroudGuardEnd(at)
    const blocked=guard>at||h.immune>at&&!marked
    if(!blocked)path?.contact?.(at)
    frames.push({u,spin,whirl:true,at,center,radius:spin.radius,marked,blocked,power:whirlDamage(spin.rank,u)})
    schedule(spin,i+spin.stride)
  }
  return frames
}
