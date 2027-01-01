import {iceShots,icicleWindow} from './zhaojun-timing.js'
import {advanceTime,tickRate} from './match-clock.js'
import {recallTick} from './wukong.js'
import {releaseLubanShot} from './luban-chain.js'
import {fieldLift,weaponOffset,confirmShot} from './attack-motion.js'
import {launches,rightHand,icicleHand} from './assets/shot-origins.js'
import {rangedActions} from './assets/ranged-actions.js'
import {consortYuActions} from './assets/consort-yu-actions.js'
export {launches}
export const {timings:rangedTiming,icicles}=rangedActions
const {flights}=rangedActions

// Scale parent action events with attack speed. Child projectile clocks
// and flight speeds remain independent after the parent launches them.
export function rangedRelease(id,duration,event=rangedTiming[id].release){
  return duration*event/rangedTiming[id].recovery
}

export function rangedImpact(id,rate,d,event){
  const type=flights[id]
  const release=rangedRelease(id,rangedTiming[id].recovery/(1000*rate),event)
  return release+Math.max(0,d-type.forward/1000-type.depth/2000)/(type.speed/1000)
}

export function arrowOrigin(u,v,arrow,yaw){
  const dx=Math.sin(yaw),dy=Math.cos(yaw)
  const ahead=Math.min(arrow.forward/1000,Math.hypot(v.x-u.x,v.y-u.y)),side=(arrow.side??0)/1000
  return {x:u.x+dx*ahead+dy*side,y:u.y+dy*ahead-dx*side}
}

// All three Volley projectiles leave along the main attack's facing.
// The copies turn toward their own recipients only after release.
export function volleyImpact(u,target,v,rate){
  const dir=target.x===u.x&&target.y===u.y?u.face:{x:target.x-u.x,y:target.y-u.y}
  const arrow=flights[169],start=arrowOrigin(u,v,arrow,Math.atan2(dir.x,dir.y))
  const travel=Math.max(0,Math.hypot(v.x-start.x,v.y-start.y)-arrow.depth/2000)
  return rangedTiming[169].release/(1000*rate)+travel/(arrow.speed/1000)
}

// The child action has its own motion clock. The first hand fires
// immediately, leaving the rest of the clip for the delayed right hand.
const arrows=consortYuActions.arrows
export const boltDelay=(arrows.right.spawn-arrows.left.spawn)/1000
const arrowStart=(type,duration)=>type===arrows.basic?
  rangedRelease(174,duration):consortYuActions.passiveStart/1000

// The projectile homes on one target. Its leading edge reaches the
// target center before the center of the projectile gets there.
export function yuImpact(hand,duration,d){
  const type=arrows[hand]
  const distance=Math.hypot(Math.max(0,d-type.forward/1000),type.side/1000)
  return arrowStart(type,duration)+type.launch/1000+Math.max(0,distance-type.depth/2000)/(type.speed/1000)
}

// Visually start at the skinned hand and converge on the target as
// the collider advances. Keep the offset on recordings for seeks.
export function rangedPoint(s){
  if(s.handX==null)return s
  const d=Math.max(0,Math.hypot(s.v.x-s.x,s.v.y-s.y)-s.hitRadius)
  const k=s.travel?d/(d+s.travel):1
  const front=s.hitRadius?(1-k)*s.hitRadius/(d+s.hitRadius):0
  return {x:s.x+s.handX*k+(s.v.x-s.x)*front,y:s.y+s.handY*k+(s.v.y-s.y)*front}
}
function delayedHand([frame,last],samples,fraction){
  const t=Math.min(1,fraction)*(last-frame)
  const i=Math.floor(t),a=samples[i],b=samples[Math.ceil(t)]
  return [frame,last,...a.map((n,j)=>n+(b[j]-n)*(t-i))]
}
export const rightBolt=duration=>delayedHand(launches[174][3],rightHand,boltDelay/duration)
export const iceOrigin=fraction=>delayedHand(launches[152][2],icicleHand,fraction)

export function rangedLaunch(id,index,duration,shot){
  const arrow=id===174?(index===3?(shot.dryad?arrows.right:arrows.left):arrows.basic):flights[id]
  const delay=id===174?arrowStart(arrow,duration)+arrow.spawn/1000:
    rangedRelease(id,duration,shot.ice?icicles[shot.offset+1]:undefined)
  return {arrow,delay}
}

// Advance a private missile toward this tick's target position.
// Release can leave only a fraction of the first tick for travel.
export function homingStep(shot,p,at){
  if(shot.flyAt>at+1e-8)return false
  const dt=shot.flyAt>at-1/tickRate?Math.max(0,at-shot.flyAt):1/tickRate
  const dx=p.x-shot.x,dy=p.y-shot.y,d=Math.hypot(dx,dy),step=shot.speed*dt
  if(d-(shot.hitRadius??0)<=step+1e-8)return true
  shot.x+=dx/d*step
  shot.y+=dy/d*step
  return false
}

// Trace a primary basic attack without advancing the real projectile.
// Pending releases use only the remainder of their first tick. A released
// shot can still land if the caster is stunned during its flight.
export function rangedArrival(g,u,s,from,until,point){
  const {v,launch}=s,recall=recallTick(v,g.time)
  const shot={x:s.x,y:s.y,hitRadius:s.hitRadius,speed:s.speed,flyAt:s.flyAt}
  let waiting=!!launch
  for(let n=1;;n++){
    const at=advanceTime(from,n/tickRate)
    if(!(at<=until+1e-8)||v.untargetableUntil>at||recall>g.time&&recall<at-1e-8)return
    if(waiting){
      if(u.stun>at)return
      if(at+1e-8<launch.at)continue
    }
    const p=point?point(v,at):v
    if(waiting){
      const start=arrowOrigin(u,p,launch.arrow,launch.yaw)
      shot.x=start.x;shot.y=start.y;shot.hitRadius=launch.arrow.depth/2000
      shot.flyAt=flightStart(launch)
      waiting=false
    }
    if(homingStep(shot,p,at))return at
  }
}

// The delayed Dryad hand spawns before it starts flying.
function flightStart({at,arrow}){
  return arrow.launch===arrow.spawn?at:at+(arrow.launch-arrow.spawn)/1000
}

export function rangedContact(g,u,s,from,until,point){
  const at=rangedArrival(g,u,s,from,until,point)
  if(at!=null&&!(s.v.invulnerable>at||!s.ice&&s.v.immune>at))return at
}

export function rangedShot(shot){
  const {u}=shot,duration=u.busy-u.attackAt
  const id=u.hero.id,index=Number(u.action.at(-1))-1
  const {arrow,delay}=rangedLaunch(id,index,duration,shot)
  const origin=shot.dryad?rightBolt(duration):shot.ice?iceOrigin(delay/duration):launches[id][index]
  shot.sourceLife=u.life
  shot.speed=arrow.speed/1000
  const at=u.attackAt+delay
  shot.launch={origin,at,offset:weaponOffset(u,at,origin),arrow,yaw:u.swingMotion.yaw}
  if(id===112||id===152){
    // Snapshot the stage before a pending shot crosses its old expiry.
    shot.launch.stage=(id===152?iceShots(u,u.attackAt):u.hits||0)+1
    shot.launch.start=u.attackAt
  }
  u.swingMotion.releasePose=origin[0]/origin[1]
  if(shot.ice&&!shot.offset)u.swingMotion.middle=at
  if(!delay){
    shot.flyAt=at
    releaseRanged(shot,at,0)
  }
  return shot
}

// Only the fraction of the current simulation step after release counts
// towards travel. Once released, the shot is independent of its caster.
export function releaseRanged(shot,t,dt){
  const {u,v,launch}=shot
  if(!u.hp||u.life!==shot.sourceLife||u.stun>t||!v.hp||v.life!==shot.life){
    shot.done=true
    return 0
  }
  if(t+1e-8<launch.at)return 0
  // Progress belongs to a released attack, even if it misses later.
  // The first icicle leaves immediately. The two delayed hands belong
  // to the same attack and must never advance the counter again.
  const id=u.hero.id
  if(id===112)releaseLubanShot(u,launch,t)
  else if(id===152&&(!shot.ice||shot.offset===-1)){
    u.hits=launch.stage
    u.icicleUntil=advanceTime(launch.start,icicleWindow)
  }
  confirmShot(u,launch.at,t)
  const [,,forward,,height]=launch.origin
  const k=Math.min(1,Math.hypot(v.x-u.x,v.y-u.y)/(forward+.25))
  shot.x=u.x+launch.offset.x*k
  shot.y=u.y+launch.offset.y*k
  const arrow=launch.arrow
  if(arrow){
    const {x,y}=arrowOrigin(u,v,arrow,launch.yaw)
    shot.handX=shot.x-x
    shot.handY=shot.y-y
    shot.x=x;shot.y=y
    shot.hitRadius=arrow.depth/2000
    if(arrow.launch!==arrow.spawn)shot.flyAt=flightStart(launch)
  }
  shot.height=height+fieldLift
  shot.travel=0
  shot.distance=Math.hypot(v.x-shot.x,v.y-shot.y)
  shot.launch=null
  return Math.max(0,Math.min(dt,t-(shot.flyAt??launch.at)))
}

export const rangedHeight=shot=>shot.height??1.4
export const rangedRise=shot=>!shot.distance?0:(shot.v.kind==='minion'?.7:1.25)-shot.height

// A dash changes the remaining slope. It cannot lift an arrow back to
// the bow or drop it instantly to ground level. Keep planar hit timing.
export function advanceRangedFlight(shot,step,distance){
  shot.height+=rangedRise(shot)*step/distance
  shot.travel+=step
}
