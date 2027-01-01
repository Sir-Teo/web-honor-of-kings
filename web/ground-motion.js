import {open,travel,castPoint} from './nav.js'

// Only walking advances the stride. Teleports, knockbacks and dashes use
// their own movement paths and must not skip frames of the next run.
export function walkGround(u,v,distance){
  const x=u.x,y=u.y
  if(u.skyLanding||u.wildLanding){
    Object.assign(u,castPoint(u,v,distance))
    if(open(u.x,u.y)){
      if(u.skyLanding)u.skyLanding={x:u.x,y:u.y}
      if(u.wildLanding)u.wildLanding={x:u.x,y:u.y}
    }
  }else travel(u,v,distance)
  const moved=Math.hypot(u.x-x,u.y-y)
  const walking=u.hero||u.squad
  u.moving=!walking||moved>0
  if(walking&&moved){
    u.runDistance=(u.runDistance||0)+moved
    u.runYaw=Math.atan2(u.x-x,u.y-y)
  }
}

export function flee(g,u,dt){
  const t=g.time
  if(!(u.fearUntil>t)||u.indomitable>t||u.launchedUntil>t||u.frozen>t||u.petrifiedUntil>t)return
  u.face=u.fleeDir
  walkGround(u,u.face,g.walkSpeed(u)*dt)
}
