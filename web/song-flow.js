import {supportDash} from './support-motion.js'
import {linkEvents} from './starburst.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {campActions} from './assets/camp-actions.js'
import {hymnInterval,hymnRadius,tuneInterval,tuneRadius} from './song-timing.js'
import {trackedStride,strideSamples} from './stride.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {halberdPosition} from './lu-bu.js'
import {flightPositions} from './wukong.js'

// Keep roster order on an exact tie, just like the live Tune pulse.
// Candidates may be real heroes or private copies with projected HP.
export function lowestHealth(candidates){
  let best
  for(const a of candidates)if(a.hp>0&&(!best||a.hp/a.max<best.hp/best.max))best=a
  return best
}

// Committed movement resolves before songs and queued skills. An airborne
// ally can still receive support at the moving center of the leap.
export function supportPath(g,h,steps,viewer=h.team){
  const dash=supportDash(g,h,viewer)
  if(dash)return steps.map(({at})=>dash(at))
  if(strikeDash(h))return steps.map(({at})=>strikeDashPoint(g,h,at))
  if(h.halberd)return steps.map(({at})=>halberdPosition(h,at))
  if(h.nimbus){
    const point=flightPositions(g)
    return steps.map(({at})=>point(h,at))
  }
  // Never require enemy vision to lead an ally's walk.
  const sample=g.settings?.leadAim&&(viewer===h.team?g.healingTracks?.get(h):h.observed)
  const track=sample&&trackedStride(g,{team:viewer},h,sample,sample.slide??sample)
  if(track)return strideSamples(h,track,steps)
}

// Snapshot only casts that already exist. The queued opening pulse may
// have to wait for the next tick. Later pulses stay on the cast clock.
export function teamEvents(g,team,viewer=team,until=Infinity,trial){
  if(!g?.heroes||g.replay)return
  const t=g.time
  let events,targeted
  for(const u of g.heroes){
    if(u.team!==team||!u.hp)continue
    const link=trial?.u===u?trial.link:u.link
    const active=u.hero?.id===184&&(u.songEnd>t||u.tuneEnd>t)
    if(!link&&!active||viewer!==team&&g.concealed(u,viewer))continue
    if(link)linkEvents(g,u,link,viewer,until,targeted??=[],trial?.u===u)
    if(!active)continue
    function add(key,pulse,end,interval,radius){
      if(!(end>t&&pulse?.left))return
      for(let left=pulse.left;left;left--){
        const due=advanceTime(end,-interval*left)
        const n=Math.max(1,Math.ceil((due-t)*tickRate-1e-8))
        const at=advanceTime(t,n/tickRate)
        if(at>until+1e-8)break
        events??=[]
        events.push({key,u,pulse,radius,n,at,order:pulse.order})
      }
    }
    add('song',u.song,u.songEnd,hymnInterval,hymnRadius)
    add('tune',u.tune,u.tuneEnd,tuneInterval,tuneRadius)
  }
  // A kill has already released the orb. Estimate its arrival at the
  // recipient's current position and update as the two move. The heal
  // runs after queued spells, before natural regeneration on that tick.
  if(team===viewer&&g.campHeals?.length)for(const orb of g.campHeals){
    const {v,life,speed,expires}=orb
    if(v.team!==team||!v.hp||v.life!==life)continue
    const travel=Math.hypot(v.x-orb.x,v.y-orb.y)/speed
    const at=impactTime(t,travel)
    if(at>until+1e-8||t+travel>expires+1e-8)continue
    targeted??=[]
    targeted.push({key:'campHeal',u:v,targets:[v],at,order:Infinity,pulse:{amount:campActions.behavior.healing.amount}})
  }
  if(!events)return targeted?.length?targeted:undefined
  events.sort(pulseOrder)
  const paths=new Map()
  for(const h of g.heroes){
    if(h.team!==team||!h.hp||viewer!==team&&g.concealed(h,viewer))continue
    paths.set(h,trial?.caster===h?events.map(trial.position):supportPath(g,h,events,viewer))
  }
  for(const [i,event] of events.entries()){
    const {u,radius,at}=event
    const origin=paths.get(u)?.[i]??u
    event.targets=[]
    for(const [a,points] of paths){
      if(a!==u&&(!a.nimbus&&a.recall>t&&a.recall<at||u.recall>t&&u.recall<at))continue
      const p=points?.[i]??a
      if(Math.hypot(origin.x-p.x,origin.y-p.y)<=radius+1e-8)event.targets.push(a)
    }
  }
  return targeted?events.concat(targeted):events
}

export const pulseOrder=(a,b)=>a.at-b.at||(a.order||0)-(b.order||0)
