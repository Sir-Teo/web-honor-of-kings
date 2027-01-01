import {steering,steerBefore} from './ground-steering.js'
import {previewWait} from './skill-buffer.js'
import {firePath,fireDistance,fireStep,fireLanes,fireFocus,cinderPath} from './angela-path.js'
import {advanceTime,tickRate} from './match-clock.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {maxStrideSpeed,stridePaths} from './stride.js'
import {dist} from './kits.js'

// Angela snapshots her lanes on cast. Walking during the queue still
// moves them, but walking during the 200 ms draw no longer does.
export function flameOrigin(g,u,slot){
  if(!steering(g,u))return u
  const wait=previewWait(g,slot)
  return wait?steerBefore(g,u,advanceTime(g.time,wait)):u
}

// Use one release deadline for stationary contacts and moving sweeps.
// An existing draw already includes the wait before the skill fired.
export function flameRelease(g,u,slot){
  const wait=u===g.player?previewWait(g,slot):0
  return advanceTime(g.time,wait+(slot?cinderPath:firePath).release)
}

const flameDash=(g,u,hidden)=>g.heroes.some(e=>
  e.team!==u.team&&e.hp&&!e.retired&&strikeDash(e)&&!hidden(e))

// The first sweep includes the nose at release even before the first
// full movement tick. The last sweep may be a fraction of a tick.
export function flameMotion(g,u,slot,hidden,draw,origin=draw?.from??flameOrigin(g,u,slot)){
  // A released orb has spent part of its flight, and Scorching
  // Barrage has gained speed since it left Angela's book.
  // Defenders can rely on committed dashes even with walk lead off.
  const flight=draw?.launched
  const lead=!flight&&!!g.settings?.leadAim
  if(!lead&&!flameDash(g,u,hidden))return
  const path=slot?cinderPath:firePath
  const wait=flight?0:(draw?.release??flameRelease(g,u,slot))-g.time
  const distance=flight?draw.left:path.distance
  const steps=[]
  let before=0
  for(let n=Math.max(1,Math.ceil(wait*tickRate-1e-8));;n++){
    const age=Math.max(0,n/tickRate-wait)
    const d=Math.min(distance,slot?age*path.speed:flight?fireStep(draw.reach-distance,age):fireDistance(age))
    steps.push({n,at:advanceTime(g.time,n/tickRate),lo:before,hi:d+path.front})
    if(d>=distance-1e-7)break
    before=d
  }
  const range=distance+path.front+(slot?path.radius+path.duration*path.drift:
    Math.hypot(path.forward,Math.max(...path.offsets)))+path.width
  // Keep distant dashes from turning on the draw guide. Once airborne,
  // a dash can enter faster than the remaining walking horizon allows.
  const limit=range+maxStrideSpeed*steps.at(-1).n/tickRate
  const committed=e=>strikeDash(e)&&(flight||dist(origin,e)<=limit)
  const paths=stridePaths(g,u,origin,steps,range,e=>!slot&&!e.hero||hidden(e),
    {dash:strikeDashPoint,committed,lead})
  // The vortex may outlast the orb's flight. Splash allows the next
  // dash step, but a direct stun cancels the rest of the displacement.
  if(slot&&paths)for(const p of paths)if(strikeDash(p.e))p.dash=at=>strikeDashPoint(g,p.e,at)
  if(paths)return {paths,steps,path,origin}
}

// Compare both rays against the same blockers. Bias toward a possible
// stop only when the moving hero keeps every predicted direct hit.
function directHits(motion,u,target,v){
  if(motion.path===cinderPath)
    return Number(flameIntercept(motion,{x:u.x,y:u.y,v,width:cinderPath.width})?.target===target)
  let count=0
  for(const lane of fireLanes(u,v,fireFocus(v)))
    if(flameIntercept(motion,lane)?.target===target)count++
  return count
}

// Flash advances the launch position along the chosen ray. The target
// still moves for only the remaining windup plus the shorter flight.
export function flameHeadings(motion,u,target,aim,advance=0){
  const points=motion?.paths.find(p=>p.e===target)?.points
  if(!points)return
  const {steps,path}=motion
  for(const [i,p] of points.entries()){
    const distance=dist(u,p)
    if(distance>advance+path.forward+steps[i].hi)continue
    if(distance<1e-8||distance<advance+path.forward)return
    const lateral=Math.abs((p.x-u.x)*aim.y-(p.y-u.y)*aim.x)
    // Reserve a third of the half-width for late steps and the fan's
    // outer lanes. The exact sweep below also checks a close crossing.
    const k=lateral?Math.min(.5,path.width*2/3/lateral):.5
    const x=p.x-u.x+(target.x-p.x)*k,y=p.y-u.y+(target.y-p.y)*k
    const length=Math.hypot(x,y)
    const split=length>1e-8?{x:x/length,y:y/length,distance:length}:aim
    const full={x:(p.x-u.x)/distance,y:(p.y-u.y)/distance,distance}
    return [split,full]
  }
}

export function flameLead(motion,u,target,aim){
  const origin=motion?.origin??u
  const choices=flameHeadings(motion,origin,target,aim)
  if(!choices)return aim
  const [split,full]=choices
  const hits=directHits(motion,origin,target,split)
  if(hits===(motion.path.offsets?.length??1))return split
  return directHits(motion,origin,target,full)>hits?full:split
}

// The closest body wins only within the same sweep. A later sidestep
// behind an earlier blocker cannot change who stopped the projectile.
export function flameIntercept(motion,p,fallen){
  const {steps,paths}=motion
  for(const [i,{lo,hi,at}] of steps.entries()){
    let first
    for(const {e,points} of paths){
      if(fallen?.has(e))continue
      const point=points?.[i]??e
      const x=point.x-p.x,y=point.y-p.y,d=x*p.v.x+y*p.v.y
      if(d<lo||d>hi+1e-8||Math.abs(x*p.v.y-y*p.v.x)>p.width+1e-8||first&&first.reach<=d)continue
      first={target:e,reach:d,at,lo,point,index:i}
    }
    if(first)return first
  }
}

// A manual ray that covers the runner now may pass behind them. Keep
// the miss marker near the time the center lane reaches their row.
export function markFlamePaths(motion,u,v,positions,mark){
  if(!motion)return
  const {steps,paths,path}=motion
  for(const {e,points} of paths){
    if(!points||!e.hero)continue
    if(positions.has(e)){
      mark(e,positions.get(e),true)
      continue
    }
    const x=e.x-u.x,y=e.y-u.y,d=x*v.x+y*v.y-path.forward
    if(d<0||d>path.distance+path.front||Math.abs(x*v.y-y*v.x)>path.width)continue
    const i=steps.findIndex((step,j)=>
      (points[j].x-u.x)*v.x+(points[j].y-u.y)*v.y<=step.hi+path.forward)
    mark(e,points.at(i),false)
  }
}
