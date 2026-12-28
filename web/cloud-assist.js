import {advanceTime,tickRate} from './match-clock.js'
import {previewWait} from './skill-buffer.js'
import {dashLanding} from './nav.js'
import {cloudReach,cloudFrames,cloudSweep} from './ying.js'
import {chase,cloudProgress,cloudSplit,cloudStrips} from './ying-timing.js'
import {assistSweep} from './sweep-assist.js'

export function cloudPath(origin,to,dir,start,power,strength,rank){
  return {wave:{start,p:origin,end:origin},duration:chase.travel,end:start+chase.travel,to,
    ...cloudSweep(origin,to,dir,power,strength,rank)}
}

export function cloudScans(t,dash,stun,wait){
  return cloudFrames(t,dash,stun,wait).map(area=>({area,n:area.n,p:area.point,at:area.at}))
}

// Search bearings on a straight path first. An arbitrary direction on
// the actual map could run into a wall and skew the candidate angles.
// Both boxes on the transition tick use the same target position.
function straightSteps(length){
  const dash={length,split:cloudSplit(length),wave:{p:{x:0,y:0}}}
  const steps=[]
  let previous=0
  for(let n=1;n/tickRate<chase.active-1e-8;n++){
    const age=n/tickRate,x=length*cloudProgress(Math.min(1,age/chase.travel))
    const {travel,trail,slash}=cloudStrips(dash,previous,{x,y:0},age)
    if(trail)steps.push({n,...trail})
    if(slash)steps.push({n,...slash})
    previous=travel
  }
  return steps
}

export function assistCloud(g,u,target,direct,{lead,group,origin=u,wait=0}){
  if(!lead&&!group||!target?.hero||!direct.x&&!direct.y||origin.x===target.x&&origin.y===target.y)return
  const start=advanceTime(g.time,wait/tickRate),distance=cloudReach(u,g.time)
  const steps=straightSteps(distance)
  const scans=dir=>cloudScans(start,cloudPath(origin,dashLanding(origin,dir,distance),dir,start,0,0,0))
  const reach=Math.hypot(distance+chase.slash.hi,chase.slash.width)
  const corner=chase.trail.width,limit=Math.atan2(corner,distance)
  return assistSweep(g,u,target,direct,{lead,group,origin,wait,steps,corner,limit,distance,reach,scans})
}

export function tapCloud(g,target,direct,locked,origin,wait){
  const u=g.player,{groupAim,leadAim:lead}=g.settings,group=groupAim&&!locked
  if(!lead&&!group)return
  wait??=Math.round(previewWait(g,1)*tickRate)
  return assistCloud(g,u,target,direct,{lead,group,origin,wait})
}
