import {beamBehind,beamReach,beamWidth,beamGap} from './beam.js'
import {beamContacts} from './beam-forecast.js'
import {walkLocked} from './ground-steering.js'
import {inSight} from './vision.js'
import {dist} from './kits.js'
import {clearLine} from './nav.js'
import {tickRate,impactCountdown,pulseLabel} from './match-clock.js'
import {exposed} from './bot-common.js'

// The shortest way out may be through either end. Reject walls and
// dangerous landings before using distance to home as a tiebreaker.
export function beamExit(g,u,a,left){
  if(left<=0)return
  const {x,y}=a.face,dx=u.x-a.x,dy=u.y-a.y
  const along=dx*x+dy*y,side=dy*x-dx*y
  const exits=[
    {x:-y,y:x,d:beamWidth-side},{x:y,y:-x,d:beamWidth+side},
    {x,y,d:beamReach-along},{x:-x,y:-y,d:along+beamBehind}
  ]
  const outside=exits.some(v=>v.d<0)
  let best=Infinity,exit
  for(const v of exits){
    if(outside&&v.d>=0)continue
    const speed=g.walkSpeed(u,v)
    // Leave half a unit of clearance where possible. Near the final
    // pulse use the time to cross the boundary, not the extra margin.
    if(!(speed>0)||v.d<=-.5)continue
    const seconds=Math.max(0,v.d)/speed
    if(seconds>=left-1e-8)continue
    v.d+=.5
    const end={x:u.x+v.x*v.d,y:u.y+v.y*v.d}
    const cost=seconds+.015*dist(end,u.spawn)
    if(cost>=best||!clearLine(u,end)||exposed(g,u,end))continue
    exit=v
    best=cost
  }
  return exit
}

export function beamWarning(g){
  const u=g.player,t=g.time
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false||g.practice?.guard.has(u)||u.teleportGuards)return
  for(const a of g.heroes){
    if(a.team===u.team||!(a.beam>t)||g.concealed(a,u.team)||!inSight(g,a,u.team,u))continue
    const times=beamContacts(g,a,u)
    if(!times.length)continue
    const last=times.at(-1),entering=beamGap(a,u)>0
    // Damage resolves before walking on each tick. The final tick
    // cannot be spent stepping out of its own hit.
    const left=last-t-1/tickRate
    const exit=entering||u.stun>t||u.nimbus||walkLocked(g,u)?null:beamExit(g,u,a,left)
    const label='Beam · '+(entering?'Entering · '+impactCountdown(times[0],t):pulseLabel(times.length))
    return {caster:a,count:times.length,first:times[0],entering,exit,last,label}
  }
}
