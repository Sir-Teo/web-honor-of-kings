import {walkTime} from './movement.js'
import {walkGround} from './ground-motion.js'
import {swingWalkTime} from './attack-motion.js'
import {advanceTime,tickRate} from './match-clock.js'

// For mobile circles, sample the current visible center again on each frame.
export const leapZone=w=>w.kind==='landing'||w.kind==='halberdSweep'
export const contactRadius=w=>leapZone(w)?w.radius+1e-8:w.radius
export const guidedBlast=w=>w.kind==='afterglow'||w.kind==='grenade'||w.kind==='air'||w.kind==='breeze'||w.kind==='prison'||leapZone(w)

// A scripted displacement changes the origin. Wait for its landing.
export function walkLocked(g,u){
  const t=g.time
  return u.teleport||u.beam>t||u.windup||u.moonUntil>t||u.lightningDash||u.dianMotion||u.excalibur||
    u.chargeDash||u.sweepDash||u.tempestDash||u.staffDash||u.strike||u.leap||u.mechJump||u.quake||
    u.hammerDash||u.halberd||u.vault||u.oak||u.tremor||u.magma||u.star?.returnAt>t||g.portal.channel?.u===u
}

export function walkStep(g,u,v,t,dt){
  if(u.shotReady>t||u.fearUntil>t)return 0
  // A release partway through this tick leaves only the remainder to walk.
  const step=walkTime(u,t,u.shotReady?Math.min(dt,t-u.shotReady):dt)
  return swingWalkTime(u,t,step)*g.walkSpeed(u,v,t)
}

// Attacks and queued hits resolve before the steering step on their tick.
// Keep the preview off the live unit, including its facing and run cycle.
export function steerBefore(g,u,until,resume=g.time){
  const pos={x:u.x,y:u.y},move=g.input.move
  const ticks=Math.ceil((until-g.time-1e-8)*tickRate)
  for(let i=1;i<ticks;i++){
    const at=advanceTime(g.time,i/tickRate)
    if(at>resume)walkGround(pos,move,walkStep(g,u,move,at,Math.min(at-resume,1/tickRate)))
  }
  return pos
}

// Only the local player can supply a held direction. Do not infer
// steering from bot orders, targeting input or forced displacements.
export function steering(g,u){
  if(u!==g.player||g.botPlayer||u.recall||u.fearUntil>g.time||u.rising>g.time)return false
  const {move,attack}=g.input
  return !attack&&!!(move.x||move.y)&&!walkLocked(g,u)
}

// Share the same pre-walk positions across overlapping fields. Only
// advance as far as the next requested scan, never the full spell.
export function steeringPath(g,u){
  const dir=g.input.move,dt=1/tickRate
  const points=[{x:u.x,y:u.y}]
  return at=>{
    const step=Math.max(0,Math.ceil((at-g.time)*tickRate-1e-8)-1)
    while(points.length<=step){
      const t=advanceTime(g.time,points.length*dt)
      const p={...points.at(-1)}
      walkGround(p,dir,walkStep(g,u,dir,t,dt))
      points.push(p)
    }
    return points[step]
  }
}
