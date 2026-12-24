import {advanceTime,tickRate} from './match-clock.js'
import {fanSpeed,fanFront} from './qiao-timing.js'
import {stridePaths} from './stride.js'
import {dist} from './kits.js'

// Keep both sweeps of the turn tick. The second starts at the exact tip,
// using only the distance left over after the outward sweep.
export function fanMotion(g,u,legs,hidden){
  if(!g.settings.leadAim||!legs.length)return
  const sweeps=[],steps=[]
  let range=0
  for(const leg of legs){
    const end=leg.wait+leg.length/fanSpeed
    const last=Math.max(1,Math.ceil(end*tickRate-1e-8))
    const tip={x:leg.x+leg.length*leg.dx,y:leg.y+leg.length*leg.dy}
    range=Math.max(range,Math.max(dist(u,leg),dist(u,tip))+Math.hypot(leg.width,fanFront))
    for(let n=steps.length+1;n<=last;n++)steps.push({n,at:advanceTime(g.time,n/tickRate)})
    const frames=sweeps[+leg.back]=[]
    let before=0
    for(let n=Math.max(1,Math.ceil(leg.wait*tickRate-1e-8));n<=last;n++){
      const at=steps[n-1].at
      const d=Math.min(leg.length,Math.max(0,n/tickRate-leg.wait)*fanSpeed)
      frames.push({n,at,lo:before-fanFront,hi:d+fanFront,width:leg.width})
      before=d
    }
  }
  const paths=stridePaths(g,u,u,steps,range+1e-8,hidden)
  if(paths)return {sweeps,paths:new Map(paths.map(p=>[p.e,p]))}
}

export function movingFanArrival(leg,e,points,frames){
  if(leg.seen?.has(e))return
  for(const {n,at,lo,hi} of frames){
    if(e.untargetableUntil>at)continue
    const point=points[n-1]
    const x=point.x-leg.x,y=point.y-leg.y,along=x*leg.dx+y*leg.dy
    if(along<lo-1e-8||along>hi+1e-8||Math.abs(x*leg.dy-y*leg.dx)>leg.width+1e-8)continue
    return {at,along,leg,target:e,point}
  }
}
