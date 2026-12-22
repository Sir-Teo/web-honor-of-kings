import {noteOrigin} from './assets/shot-origins.js'
import {launchPoint} from './global-shot.js'

// Earworm's LOD3 TrailRenderer. Store match ticks, never render frames.
// Height belongs to each bounce leg and resets at the next impact.
export const noteTrailLife=.4
// Older match recordings use a fixed quarter-second hop.
export const noteHeight=(remaining,duration=.25)=>1.4+(remaining&&duration?Math.sin(Math.PI*Math.min(1,remaining/duration)):0)
export {noteRelease} from './song-timing.js'

export function notePoint(n){
  if(n.release==null||n.target||n.contacts||!n.origin)return {x:n.x,y:n.y,height:noteHeight(n.remaining,n.legTime)}
  const travel=(n.x-n.origin.x)*n.dx+(n.y-n.origin.y)*n.dy
  return launchPoint(n,noteOrigin,1.4,travel)
}

export function sampleTrail(points,now,head,life=noteTrailLife){
  const last=points.at(-1)
  if(last&&(now<last.t-1e-6||now-last.t>.12))points.length=0
  if(points.length&&Math.abs(last.t-now)<1e-6){
    // A point-blank hit can leave the hand and touch the enemy on one tick.
    if(!last.launch||Math.abs(last.y-head.y)<1e-6)points.pop()
  }
  points.push({...head,t:now})
  while(points.length>2&&points[1].t<=now-life)points.shift()
}

export function sampleNote(points,t,n){
  const p=notePoint(n)
  sampleTrail(points,t,{x:p.x,y:p.height,z:p.y})
}

export function launchNote(points,n){
  const p=notePoint({...n,...n.origin,target:null})
  sampleTrail(points,n.start,{x:p.x,y:p.height,z:p.y,launch:true})
}

// A seek may land halfway through a rebound or just after the last hit.
// Adjacent spell segments of a cast share the same caster and release time.
export function replayTrail(points,path,now){
  const {at,props,points:p,until,tip,corner}=path
  if(props.origin&&props.start>=at-.12){
    if(props.release!=null)launchNote(points,props)
    else if(props.start<at)sampleNote(points,props.start,props.origin)
  }
  if(corner)sampleTrail(points,corner.t,corner)
  for(let i=0;i<p.length;i+=4){
    const time=at+p[i]
    if(time>now+1e-6)break
    const n={x:p[i+1],y:p[i+2],remaining:p[i+3],legTime:props.legTime}
    sampleNote(points,Math.min(now,time),props.origin&&path.target==null&&!path.instant?{...props,...n}:n)
  }
  if(tip&&now>=until)sampleNote(points,until,{...tip,legTime:props.legTime})
}
