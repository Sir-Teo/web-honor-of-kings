import {supportDash} from './support-motion.js'
import {advanceTime,tickRate,impactTime} from './match-clock.js'
import {trackedStride} from './stride.js'
import {travel} from './nav.js'
import {riverMotion} from './river-motion.js'
import {projectilePoint} from './kaizer-motion.js'
import {ridePath} from './wukong.js'
import {halberdPosition} from './lu-bu.js'

export const linkRange=12,linkWarning=10,linkInterval=.5,linkCount=10
export const linkStart=link=>advanceTime(linkEnd(link),-linkInterval*linkCount)
export const linkEnd=link=>advanceTime(link.next,(link.left-1)*linkInterval)
export function startLink(u,ally,t){
  return {ally,life:ally.life,next:advanceTime(t,linkInterval),left:linkCount,item:u.roam.id}
}
export function linked(u,link=u.link){
  const a=link?.ally
  return !!(u.hp&&a?.hp&&link.left&&a.life===link.life&&
    Math.hypot(a.x-u.x,a.y-u.y)<=linkRange+1e-8)
}

export function linkPartner(g,h){
  const owner=h.link?h:g.heroes.find(u=>u.team===h.team&&u.link?.ally===h)
  if(!owner||!linked(owner))return
  const {link}=owner,partner=h===owner?link.ally:owner
  const distance=Math.hypot(owner.x-link.ally.x,owner.y-link.ally.y)
  return {owner,partner,link,distance,warning:distance>=linkWarning}
}

// The timer counts all remaining pulses. Show how many
// pulses that can reach the partner before a projected separation.
export function linkRisk(link,forecast){
  const count=forecast?.rows.find(r=>r.key==='starburst')?.left??0
  if(count>=link.left)return ''
  return count?'Link may break after '+count+(count===1?' pulse':' pulses'):'Link may break before next pulse'
}

// Each endpoint has its own combat clock. The HP grant scales with
// the owner's current stats, while mana uses the recipient's maximum.
export function linkGrant(u,h,at,combat=h.heroCombat){
  const rate=combat>at-1+1e-8?.2:1
  return {hp:(500+40*(u.level-1)+.2*u.max)*rate/linkCount,mana:.025*(h.maxMana||0)*rate}
}

// Roam checks a link after attack dashes, before Halberd, Nimbus and
// normal walking. Sample both ends at that same phase even with Lead off.
function runner(g,h,viewer,casting=false){
  const dash=supportDash(g,h,viewer)
  if(dash)return dash
  if(h.tempestDash)return at=>projectilePoint(g,h,at)
  if(h.staffDash?.to||h.chargeDash?.to||h.lightningDash?.end){
    const path=riverMotion(g,h)
    if(path)return at=>at+1e-8>=path.end?path.to:path.point(at)
    return
  }
  if(h.halberd)return at=>halberdPosition(h,advanceTime(at,-1/tickRate))
  if(h.nimbus)return casting?undefined:ridePath(g,h).before
  if(!g.settings?.leadAim)return
  const sample=viewer===h.team?g.healingTracks?.get(h):h.observed
  const stride=sample&&trackedStride(g,{team:viewer},h,sample,sample.slide??sample)
  if(!stride)return
  const point={x:h.x,y:h.y},dir={x:stride.dx,y:stride.dy}
  return (at,n)=>{
    if(n>1)travel(point,dir,stride.speed/tickRate)
    return point
  }
}

// Unlike a healing circle the tether cannot reconnect. Stop on the
// first separated tick, even when neither endpoint is due a pulse.
export function linkEvents(g,u,link,viewer,until,events,casting=false){
  const a=link.ally,t=g.time
  if(viewer!==u.team&&g.concealed(a,viewer)||!linked(u,link))return
  const from=runner(g,u,viewer,casting),to=runner(g,a,viewer)
  const targets=[u,a]
  let tick=0
  for(let i=0;i<link.left;i++){
    const at=impactTime(t,link.next+i*linkInterval-t)
    if(at>until+1e-8||a.recall>t&&a.recall<at||!casting&&u.recall>t&&u.recall<at)break
    if(from||to){
      const steps=Math.round((at-t)*tickRate)
      while(tick<steps){
        const time=advanceTime(t,++tick/tickRate)
        const p=from?from(time,tick):u,q=to?to(time,tick):a
        if(Math.hypot(p.x-q.x,p.y-q.y)>linkRange+1e-8)return
      }
    }
    // Roaming resolves before any queued skills or projectile impacts.
    events.push({key:'starburst',at,u,targets,order:-1})
  }
}
