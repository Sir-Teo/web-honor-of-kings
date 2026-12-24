import {advanceTime,tickRate,impactTime} from './match-clock.js'
import {trackedStride} from './stride.js'
import {travel} from './nav.js'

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

// Each endpoint has its own combat clock. The HP grant scales with
// the owner's current stats, while mana uses the recipient's maximum.
export function linkGrant(u,h,at,combat=h.heroCombat){
  const rate=combat>at-1+1e-8?.2:1
  return {hp:(500+40*(u.level-1)+.2*u.max)*rate/linkCount,mana:.025*(h.maxMana||0)*rate}
}

function runner(g,h,viewer){
  if(!g.settings?.leadAim)return
  const sample=viewer===h.team?g.healingTracks?.get(h):h.observed
  const stride=sample&&trackedStride(g,{team:viewer},h,sample,sample.slide??sample)
  if(stride)return {x:h.x,y:h.y,dir:{x:stride.dx,y:stride.dy},step:stride.speed/tickRate}
}

// Unlike a healing circle the tether cannot reconnect. Stop on the
// first separated tick, even when neither endpoint is due a pulse.
export function linkEvents(g,u,link,viewer,until,events,casting=false){
  const a=link.ally,t=g.time
  if(viewer!==u.team&&g.concealed(a,viewer)||!linked(u,link))return
  const from=runner(g,u,viewer),to=runner(g,a,viewer)
  const targets=[u,a]
  let walked=0
  for(let i=0;i<link.left;i++){
    const at=impactTime(t,link.next+i*linkInterval-t)
    if(at>until+1e-8||a.recall>t&&a.recall<at||!casting&&u.recall>t&&u.recall<at)break
    if(from||to){
      const steps=Math.round((at-t)*tickRate)-1
      const p=from??u,q=to??a
      while(walked<steps){
        if(from)travel(from,from.dir,from.step)
        if(to)travel(to,to.dir,to.step)
        if(Math.hypot(p.x-q.x,p.y-q.y)>linkRange+1e-8)return
        walked++
      }
    }
    // Roaming resolves before any queued skills or projectile impacts.
    events.push({key:'starburst',at,u,targets,order:-1})
  }
}
