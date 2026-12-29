import {soulLane,soulActive,soulDistance,soulProgress,soulSpeed,soulFront,heartSpeed,heartFront,heartLifetime} from './daji-timing.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {takeoffTick,halberdLandingPoint} from './lu-bu.js'
import {sweepFrames} from './stride.js'
import {coversStrike} from './strike-shapes.js'
import {dist} from './kits.js'

export const heartTravel=(i,d)=>Math.max(0,d-heartFront(i))/heartSpeed(i)

// Soul Impact has no lock to lose. Even its final stationary sweep can
// overlap a landing, after the nose has passed the original position.
export function soulTouchdown(t,release,origin,face,e){
  if(!halberdLandingPoint(e,impactTime(t,release+soulActive-t)))return
  return soulSweep(t,release,origin,face,at=>halberdLandingPoint(e,at))
}

export function soulSweep(t,release,origin,face,position){
  const wave={area:soulLane,release,speed:soulSpeed,front:soulFront,duration:soulActive}
  const frames=sweepFrames(t,wave)
  // A wave already moving when the follow-up is held has swept part
  // of the lane. Its rear edge starts at the current position.
  if(t>release)frames[0].lo+=soulDistance*soulProgress(t-release)
  for(const frame of frames){
    const point=position(frame.at)
    if(point&&coversStrike(frame,origin,face,point))return frame.at
  }
}

// Re-aim at the pre-walk position each tick. Even a release exactly
// on the boundary can touch a target inside the leading edge.
export function stepHeart(s,e,t,dt){
  const age=t-s.start,life=heartLifetime(s.i)
  dt=Math.max(0,Math.min(dt,age)-Math.max(0,age-life))
  const dx=e.x-s.x,dy=e.y-s.y,d=Math.hypot(dx,dy),step=dt*heartSpeed(s.i)
  if(d<=step+heartFront(s.i)+1e-8)return 'hit'
  s.x+=dx*step/d;s.y+=dy*step/d
  return age<life?'flight':'expired'
}

export function heartArrival(t,i,origin,start,v,position){
  const first=impactTime(t,start-t)
  if(v.untargetableUntil>first)return
  // The windup pins the target in place. A homing shot loses its lock
  // before contact on the lift tick, even if its flight would outlast the leap.
  if(v.halberd||!position||position(v,advanceTime(first,1/tickRate))===v){
    const landed=halberdLandingPoint(v,first)
    const wait=heartTravel(i,dist(origin,landed??v))
    if(wait+Math.max(0,t-start)<=heartLifetime(i)+1e-8){
      const at=impactTime(t,Math.max(0,start-t)+wait)
      if(landed||at<takeoffTick(v,t))return at
    }
    return
  }
  const probe={x:origin.x,y:origin.y,start,i}
  for(let at=first;;at=advanceTime(at,1/tickRate)){
    const state=stepHeart(probe,position(v,at),at,1/tickRate)
    if(state==='hit')return at
    if(state==='expired')return
  }
}

// Only trace hearts that have already chosen this life. An unreleased
// wave starts at the caster, including any change of origin during draw.
export function dajiContact(t,p,h){
  const origin=p.drawing?p.u:p,delay=p.drawing?Math.max(0,p.release-t):0
  if(p.target){
    if(p.target!==h||p.life!==h.life)return
    const wait=delay+heartTravel(p.i,dist(h,origin))
    if(t+wait<=p.start+heartLifetime(p.i)+1e-8&&impactTime(t,wait)<takeoffTick(h,t))return wait
  }else if(!p.struck.has(h)){
    const x=h.x-origin.x,y=h.y-origin.y,d=x*p.dx+y*p.dy
    if(d>=-soulFront-1e-8&&d<=p.left+soulFront+1e-8&&Math.abs(x*p.dy-y*p.dx)<=p.width+1e-8)
      return delay+Math.max(0,d-soulFront)/soulSpeed
  }
}
