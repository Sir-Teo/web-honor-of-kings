import {fieldLift,weaponOffset,confirmShot} from './attack-motion.js'
import {launches,rightHand} from './assets/shot-origins.js'
import {lubanActions} from './assets/luban-actions.js'
import {consortYuActions} from './assets/consort-yu-actions.js'
import {houYiActions} from './assets/hou-yi-actions.js'
export {launches}

// The half-second attack animation is already scaled by attack speed.
// Prefer a measured launch time when the attack has one.
const releases={112:lubanActions.attackRelease,169:houYiActions.attackRelease,174:consortYuActions.attackRelease}
export function launchDelay(id,[frame,last],duration){
  if(releases[id])return duration*releases[id]/500
  return duration*frame/last
}

// The child action has its own motion clock. The first hand fires
// immediately, leaving the rest of the clip for the delayed right hand.
const arrows=consortYuActions.arrows
export const boltDelay=(arrows.right.spawn-arrows.left.spawn)/1000
const arrowStart=(type,duration)=>type===arrows.basic?
  duration*consortYuActions.attackRelease/500:consortYuActions.passiveStart/1000

// The projectile homes on one target. Its leading edge reaches the
// target center before the center of the projectile gets there.
export function yuImpact(hand,duration,d){
  const type=arrows[hand]
  const distance=Math.hypot(Math.max(0,d-type.forward/1000),type.side/1000)
  return arrowStart(type,duration)+type.launch/1000+Math.max(0,distance-type.depth/2000)/(type.speed/1000)
}

// Visually start at the skinned hand and converge on the target as
// the collider advances. Keep the offset on recordings for seeks.
export function yuPoint(s){
  if(!s.hitRadius)return s
  const d=Math.max(0,Math.hypot(s.v.x-s.x,s.v.y-s.y)-s.hitRadius)
  const k=s.travel?d/(d+s.travel):1
  const front=(1-k)*s.hitRadius/(d+s.hitRadius)
  return {x:s.x+s.handX*k+(s.v.x-s.x)*front,y:s.y+s.handY*k+(s.v.y-s.y)*front}
}
export function rightBolt(duration){
  const [frame,last]=launches[174][3]
  const t=Math.min(last-frame,boltDelay*(last-frame)/duration)
  const i=Math.floor(t),a=rightHand[i],b=rightHand[Math.ceil(t)]
  return [frame,last,...a.map((n,j)=>n+(b[j]-n)*(t-i))]
}

export function rangedShot(shot){
  const {u}=shot,duration=u.busy-u.attackAt
  const id=u.hero.id,index=Number(u.action.at(-1))-1
  const origin=shot.dryad?rightBolt(duration):launches[id][index]
  const arrow=id===174?(index===3?(shot.dryad?arrows.right:arrows.left):arrows.basic):null
  shot.sourceLife=u.life
  const at=u.attackAt+(arrow?arrowStart(arrow,duration)+arrow.spawn/1000:launchDelay(id,origin,duration))
  shot.launch={origin,at,offset:weaponOffset(u,at,origin),arrow}
  if(releases[id])u.swingMotion.releasePose=origin[0]/origin[1]
  if(arrow)shot.launch.yaw=u.swingMotion.yaw
  if(arrow===arrows.left)releaseRanged(shot,at,0)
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
  confirmShot(u,launch.at,t)
  const [,,forward,,height]=launch.origin
  const k=Math.min(1,Math.hypot(v.x-u.x,v.y-u.y)/(forward+.25))
  shot.x=u.x+launch.offset.x*k
  shot.y=u.y+launch.offset.y*k
  const arrow=launch.arrow
  if(arrow){
    const yaw=launch.yaw,dx=Math.sin(yaw),dy=Math.cos(yaw)
    const ahead=Math.min(arrow.forward/1000,Math.hypot(v.x-u.x,v.y-u.y)),side=arrow.side/1000
    const x=u.x+dx*ahead+dy*side,y=u.y+dy*ahead-dx*side
    shot.handX=shot.x-x
    shot.handY=shot.y-y
    shot.x=x;shot.y=y
    shot.hitRadius=arrow.depth/2000
    shot.speed=arrow.speed/1000
    if(arrow.launch!==arrow.spawn)shot.flyAt=launch.at+(arrow.launch-arrow.spawn)/1000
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
