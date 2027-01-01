import {gaoActions} from './assets/gao-actions.js'
import {advanceTime,tickRate} from './match-clock.js'

const shadow=gaoActions.split.shadow
const speed=shadow.speed/1000
export const shadowDelay=shadow.delay/1000
export const doubleDuration=.5
export function shadowLaunch(center,face,start){
  const length=Math.hypot(face.x,face.y)
  const dx=length?face.x/length:1,dy=length?face.y/length:0
  return {x:center.x+(dx*shadow.forward+dy*shadow.side)/1000,
    y:center.y+(dy*shadow.forward-dx*shadow.side)/1000,
    start,time:start,end:start+shadow.lifetime/1000}
}

// The hit event depends on the homing track completing. Step against
// the selected life only, including any part of the launch tick left.
export function seekShadow(p,target,time){
  const x=target.x-p.x,y=target.y-p.y,d=Math.hypot(x,y)
  const step=Math.max(0,Math.min(p.end,time)-p.time)*speed
  const reached=d<=step+1e-8
  if(d>1e-8)p.v={x:x/d,y:y/d}
  else p.v??={x:1,y:0}
  p.x=reached?target.x:p.x+p.v.x*step
  p.y=reached?target.y:p.y+p.v.y*step
  p.time=time
  return reached
}

// Project a private copy through any known movement, then use the
// last visible point. Never advance the live projectile from a guide.
export function shadowArrival(now,flight,target,points,first=1){
  const p={...flight}
  let point=target,at=now
  for(let n=1;at<p.end;n++){
    at=advanceTime(at,1/tickRate)
    if(n<first||at+1e-8<p.start)continue
    point=points?.[n]??point
    if(seekShadow(p,point,at))return at
  }
  return Infinity
}

// The shadow prefab supplies its own local offset from the projectile.
export function shadowPose(p,target,hit){
  const {x,y,v,start,time}=p
  const remaining=hit?0:Math.hypot(target.x-x,target.y-y)/speed
  return {x,y,v,start,contact:time-start+remaining}
}

// Old recordings and Wukong use an immediate half-second double.
// Gao's last emitter ends .52s after attachment. Hold the approach
// on unusually long flights so it cannot fade out before contact.
export const doubleEnd=contact=>contact==null?doubleDuration:Math.max(shadowDelay+.52,contact+.37)
export function shadowElapsed(age,contact){
  if(contact==null)return age
  const t=age-shadowDelay
  return Math.min(t,Math.max(.15,age-contact+.15))
}
