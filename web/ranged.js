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

// Consort Yu's right bolt follows the left by 50 ms in both the viewer
// and combat. Convert that delay to frames at the actual playback rate.
export const boltDelay=.05
export function rightBolt(duration){
  const [frame,last]=launches[174][3]
  const t=Math.min(last-frame,boltDelay*last/duration)
  const i=Math.floor(t),a=rightHand[i],b=rightHand[Math.ceil(t)]
  return [frame,last,...a.map((n,j)=>n+(b[j]-n)*(t-i))]
}

export function rangedShot(shot){
  const {u}=shot,duration=u.busy-u.attackAt
  const id=u.hero.id,index=Number(u.action.at(-1))-1
  const origin=shot.dryad?rightBolt(duration):launches[id][index]
  // Yu's fourth action delegates both hands to a separate child action.
  // Keep the same pose-based fallback as the two-shot lane forecast.
  const ordinary=id===174&&index===3?undefined:id
  shot.sourceLife=u.life
  const at=u.attackAt+launchDelay(ordinary,origin,duration)+(shot.dryad?boltDelay:0)
  shot.launch={origin,at,offset:weaponOffset(u,at,origin)}
  if(releases[ordinary])u.swingMotion.releasePose=origin[0]/origin[1]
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
  shot.height=height+fieldLift
  shot.travel=0
  shot.distance=Math.hypot(v.x-shot.x,v.y-shot.y)
  shot.launch=null
  return Math.max(0,Math.min(dt,t-launch.at))
}

export const rangedHeight=shot=>shot.height??1.4
export const rangedRise=shot=>!shot.distance?0:(shot.v.kind==='minion'?.7:1.25)-shot.height

// A dash changes the remaining slope. It cannot lift an arrow back to
// the bow or drop it instantly to ground level. Keep planar hit timing.
export function advanceRangedFlight(shot,step,distance){
  shot.height+=rangedRise(shot)*step/distance
  shot.travel+=step
}
