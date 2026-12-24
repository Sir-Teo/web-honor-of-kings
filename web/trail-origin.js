import {floor,move} from './replay-motion.js'

// Sample the same walk or replay path for every particle born between draws.
// World-space emitters can also retain the heading at birth.
export function origin(pool,slot,at,path,track,p,time,step,yaw){
  const mark=pool[slot]??={hp:1}
  if(path){
    if(yaw!=null)mark.face??={}
    // A recording can begin while a boost is already in progress.
    at=Math.max(at,path.times[0])
    const travel=path.changes.replayTravel
    const index=travel?floor(travel,at,2):-1
    move(mark,path,at,index>=0&&travel[index+1])
  }else if(mark.at!==at){
    const f=step?Math.min(1,Math.max(0,(time-at)/step)):0
    mark.x=f?p.x+(track.x-p.x)*f:p.x
    mark.y=f?p.y+(track.y-p.y)*f:p.y
    mark.at=at
    mark.yaw=yaw
  }
  return mark
}
