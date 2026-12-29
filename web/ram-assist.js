import {ramDistance,ramDepth,ramWidth,ramDuration,ramTravel} from './lian-po-timing.js'
import {sweepPoint,sweepStrip} from './dash-sweep.js'
import {advanceTime,tickRate} from './match-clock.js'
import {dashLanding} from './nav.js'
import {brandPoint} from './kaizer.js'
import {assistSweep} from './sweep-assist.js'

const ticks=Math.ceil(ramDuration*tickRate-1e-8)
const corner=Math.hypot(ramDepth,ramWidth)
const limit=Math.atan2(ramWidth,ramDistance-ramDepth)

// A straight sweep supplies possible angles. Always test them again with
// the actual terrain and stationary tail, just as the release guide does.
const steps=Array.from({length:ticks},(_,i)=>{
  const forward=n=>ramDistance*Math.min(1,n/(tickRate*ramTravel))
  return {n:i+1,lo:forward(i)-ramDepth,hi:forward(i+1)+ramDepth,width:ramWidth}
})

export function ramPath(origin,dir,start){
  const wave={p:origin,end:origin,r:ramWidth,start}
  return {wave,dir,to:dashLanding(origin,dir,ramDistance),end:start+ramDuration,travel:ramTravel,depth:ramDepth}
}

export function ramScans(dash,time,until,wait=0){
  const frames=[]
  let from=dash.wave.end
  for(let n=wait+1;n<=until;n++){
    const at=advanceTime(time,n/tickRate),p=sweepPoint(dash,at)
    frames[n]={at,n,p,area:sweepStrip(dash,from,p)}
    if(at+1e-8>=dash.end)break
    from=p
  }
  return frames
}

export function assistRam(g,u,target,direct,{lead,group,origin=u,wait=0}){
  const start=advanceTime(g.time,wait/tickRate)
  const scans=v=>ramScans(ramPath(origin,v,start),start,ticks).slice(1)
  const reach=Math.hypot(ramDistance+ramDepth,ramWidth)
  return assistSweep(g,u,target,direct,{lead,group,origin,wait,steps,corner,limit,distance:ramDistance,reach,scans,dashPoint:brandPoint})
}
