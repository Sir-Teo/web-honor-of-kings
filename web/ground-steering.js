import {fork} from './unit.js'
import {fountainSpeed,fountainCrossing,onSpeedPlatform} from './fountain.js'
import {nimbusPoint} from './wukong.js'
import {coversStrike} from './strike-shapes.js'
import {walkPending} from './stride.js'
import {walkTime} from './movement.js'
import {landWildfire} from './ying-stats.js'
import {walkGround} from './ground-motion.js'
import {swingWalkTime} from './attack-motion.js'
import {advanceTime,tickRate} from './match-clock.js'

// For mobile attacks, sample the current visible center again on each frame.
export const leapZone=w=>w.kind==='landing'||w.kind==='halberdSweep'
export const contactRadius=w=>leapZone(w)||w.kind==='timeLapse'?w.radius+1e-8:w.radius
export const delayedBlast=w=>w.kind==='afterglow'||w.kind==='grenade'||w.kind==='air'||w.kind==='prison'||w.kind==='slam'
export const guidedBlast=w=>delayedBlast(w)||w.kind==='breeze'||w.kind==='judgment'||w.kind==='timeLapse'||leapZone(w)||w.kind==='thrust'

// Use the same squared range gate as Match.enemies before the angle test.
// Only bot movement pads the boundary to leave room for another step.
export function insideBlast(w,p,radius=contactRadius(w),pad=0){
  const x=p.x-w.x,y=p.y-w.y
  if(w.kind==='slam'||w.kind==='judgment'||w.kind==='timeLapse')return x*x+y*y<=(radius+pad)**2
  if(!w.sector)return Math.sqrt(x*x+y*y)<=radius+pad
  if(x*x+y*y>(radius+pad)**2)return false
  if(!pad)return coversStrike(w.sector,w,w.swing.dir,p)
  return sectorSide(w,x,y,1)>=-pad||sectorSide(w,x,y,-1)>=-pad
}

// Lu Bu's arc exceeds 180°. Behind him both signed distances are
// negative. Test both edges so a path past the tip cannot re-enter.
function sectorSide(w,x,y,sign){
  const dir=w.swing.dir,c=w.sector.cos
  return (x*dir.x+y*dir.y)*Math.sqrt(1-c*c)+sign*c*(y*dir.x-x*dir.y)
}

// Clip a walk to the outer circle. The safe rear wedge is convex, so
// both clipped endpoints must lie behind the blade for the chord to miss.
export function crossesSector(w,p,end){
  const x=p.x-w.x,y=p.y-w.y,dx=end.x-p.x,dy=end.y-p.y
  const length=dx*dx+dy*dy
  if(!length)return insideBlast(w,p)
  const dot=x*dx+y*dy,disc=dot*dot-length*(x*x+y*y-w.radius*w.radius)
  if(disc<0)return false
  const root=Math.sqrt(disc)
  const lo=Math.max(0,(-dot-root)/length),hi=Math.min(1,(root-dot)/length)
  if(lo>hi)return false
  const front=t=>sectorSide(w,x+dx*t,y+dy*t,1)>=-1e-8||sectorSide(w,x+dx*t,y+dy*t,-1)>=-1e-8
  return front(lo)||front(hi)
}

export function rearExit(w,p,v,budget){
  let distance=0
  for(const sign of [-1,1]){
    const start=sectorSide(w,p.x-w.x,p.y-w.y,sign)
    const rate=sectorSide(w,v.x,v.y,sign)
    if(start+rate*budget>=-1e-8)return Infinity
    if(start>=0)distance=Math.max(distance,-start/rate)
  }
  return distance
}

// A scripted displacement changes the origin. Wait for its landing.
export function walkLocked(g,u){
  const t=g.time
  return u.teleport||u.beam>t||u.windup||u.moonUntil>t||u.lightningDash||u.dianMotion||u.excalibur||
    u.chargeDash||u.sweepDash||u.tempestDash||u.staffDash||u.strike||u.leap||u.mechJump||u.quake||
    u.hammerDash||u.halberd||u.vault||u.oak||u.tremor||u.magma||u.star?.returnAt>t||g.portal.channel?.u===u
}

export function walkStep(g,u,v,t,dt,p=u){
  if(u.shotReady>t||u.fearUntil>t)return 0
  // A release partway through this tick leaves only the remainder to walk.
  const step=walkTime(u,t,u.shotReady?Math.min(dt,t-u.shotReady):dt)
  const seconds=swingWalkTime(u,t,step)
  if(!u.hero||u.team==null)return seconds*g.walkSpeed(u,v,t)
  // Keep skill stats on the real actor but evaluate the platform at
  // the projected position. A multi-tick path can cross either edge.
  const inside=onSpeedPlatform(u,p)
  const speed=g.walkSpeed(u,v,t,fountainSpeed(u,t,inside))
  const distance=seconds*speed
  const edge=distance>0?fountainCrossing(u,v,distance,p):null
  if(edge==null)return distance
  return edge+(seconds-edge/speed)*g.walkSpeed(u,v,t,fountainSpeed(u,t,!inside))
}

// A new hold wins over an older flick, even in the same direction.
export function steeringInput(g){
  const {move,flick}=g.input
  if(move.x||move.y)return move
  if(!g.botPlayer&&!g.replay)return flick
}

// Between ticks, a released flick is only a preview. During the tick
// the input queue supplies it as a move so a queued cast can see it.
export function singleStep(g){
  const {move,flick,sampledFlick}=g.input
  return sampledFlick||!!flick&&!move.x&&!move.y
}

// Attacks and queued hits resolve before the steering step on their tick.
// Keep the preview off the live unit, including its facing and run cycle.
// A buffered cast released before the movement pass can include step zero.
export function steerBefore(g,u,until,resume=g.time,origin=u,first=1){
  const pos={x:origin.x,y:origin.y},move=steeringInput(g)
  if(!move)return pos
  let ticks=Math.ceil((until-g.time-1e-8)*tickRate)
  // A lock can consume the flick. Never postpone it until a later
  // release, or repeat it in the second half of a split cast preview.
  if(singleStep(g))ticks=Math.min(ticks,walkPending(g,g.player)?1:2)
  for(let i=first;i<ticks;i++){
    const at=advanceTime(g.time,i/tickRate)
    if(at>resume)walkGround(pos,move,walkStep(g,u,move,at,Math.min(at-resume,1/tickRate),pos))
  }
  return pos
}

// Only the local player can supply a direction. Do not infer
// steering from bot orders, targeting input or forced displacements.
export function steering(g,u,allowAttack=false){
  if(u!==g.player||g.botPlayer||u.recall||u.fearUntil>g.time||u.rising>g.time)return false
  return (allowAttack||!g.input.attack)&&!!steeringInput(g)&&!walkLocked(g,u)
}

// A damaging hit removes out-of-combat speed before that tick's walk.
// Never advance the player's real combat or recovery clocks.
export function combatRunner(u,at){
  return at!=null&&Object.assign(fork(u),{lastFight:at,combatUntil:at+5})
}

// Share the same pre-walk positions across overlapping fields. Only
// advance as far as the next requested scan, never the full spell.
// A buffered skill can be consumed before the current tick's walk.
export function steeringPath(g,u,fightAt,walkAs,from=g.time){
  if(u.nimbus){
    // A committed ride needs no joystick direction. Sample the pose
    // immediately before the impact tick, including the boarding motion.
    return at=>{
      const n=Math.ceil((at-g.time)*tickRate-1e-8)-1
      if(n<1)return u
      const p={}
      nimbusPoint(u,advanceTime(g.time,n/tickRate),p)
      return p
    }
  }
  const dir=steeringInput(g)
  const limit=!dir?0:singleStep(g)?1:Infinity
  const dt=1/tickRate
  const fighting=combatRunner(u,fightAt)
  const points=[{x:u.x,y:u.y}]
  return at=>{
    const step=Math.min(limit,Math.max(0,Math.ceil((at-from)*tickRate-1e-8)-1))
    while(points.length<=step){
      const t=advanceTime(from,points.length*dt)
      const p={...points.at(-1)}
      const actor=fighting&&t>=fightAt?fighting:u
      if(actor.wildLanding&&actor.wildUntil>t){
        p.wildLanding??=actor.wildLanding
        p.wildUntil=actor.wildUntil
      }
      walkGround(p,dir,walkStep(g,walkAs?walkAs(actor,t):actor,dir,t,dt,p))
      // The next tick resolves the landing before any contact scans.
      if(p.wildLanding)landWildfire(p,advanceTime(t,dt))
      points.push(p)
    }
    const point=points[step]
    if(u.wildLanding&&at>=u.wildUntil&&!step&&!u.skyLanding){
      const landed={...point,wildLanding:u.wildLanding,wildUntil:u.wildUntil}
      landWildfire(landed,at)
      return {x:landed.x,y:landed.y}
    }
    return point
  }
}
