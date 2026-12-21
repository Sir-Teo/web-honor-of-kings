// AGE action times are milliseconds. Keep them in the same clock for
// live collision, the stationary aim guide and interpolated field frames.
import {devaraActions} from './assets/devara-actions.js'
const {judgment:j}=devaraActions
export const judgmentReach=(j.forward+j.travel)/1000
export const judgmentRadius=j.radius/1000,judgmentSpeed=j.speed/1000
export const judgmentRelease=j.spawn/1000,judgmentCast=j.contacts[0].blast/1000
export const judgmentRecovery=j.recovery/1000,judgmentFlight=j.span/1000
export const judgmentDelay=judgmentRecovery-judgmentFlight

// Split the first contact test at the frame where its radius doubles.
// The 4 ms gap between the two tests is present in S2B3.
const [early,late]=j.contacts
const windows=[
  {...early,start:j.spawn,end:j.expand,r:j.initialRadius/1000},
  {...early,start:j.expand,r:judgmentRadius},
  {...late,r:judgmentRadius}
]
const along=t=>(j.forward+Math.min(j.travel,t*j.speed/1000))/1000
const slowed=(t,at)=>along(at)+(t-at)*j.slow/1e6
// Bots estimate the hit time from the visible target's predicted range.
// A nearer interceptor can change the branch after a cast is committed.
export const judgmentBlastTime=d=>(d<=along(early.end)+judgmentRadius?early:late).blast/1000
const point=(origin,v,d)=>({x:origin.x+v.x*d,y:origin.y+v.y*d})

// The enemy center enters the moving circle at the near intersection
// with the aim line. A hit changes speed without retargeting the orb.
function firstContact(g,u,origin,v,from,to,hidden){
  let found
  for(const w of windows){
    const start=Math.max(w.start,from),end=Math.min(w.end,to)
    if(start>end+1e-6)continue
    const front=along(end),back=along(start)
    for(const e of g.enemies(u,front+w.r+1e-8,origin)){
      if(e.kind==='tower'||e.kind==='base'||hidden?.has(e))continue
      const x=e.x-origin.x,y=e.y-origin.y
      const axis=x*v.x+y*v.y,side=x*v.y-y*v.x
      if(Math.abs(side)>w.r)continue
      const half=Math.sqrt(w.r*w.r-side*side)
      if(axis+half<back-1e-8||axis-half>front+1e-8)continue
      const at=Math.max(start,((axis-half)*1000-j.forward)*1000/j.speed)
      if(!found||at<found.at)found={at,target:e,blast:w.blast}
    }
    if(found)return found
  }
}

export function judgmentGuide(g,u,v,hidden){
  const hit=firstContact(g,u,u,v,0,j.span,hidden)
  const distance=hit?slowed(hit.blast,hit.at):judgmentReach
  return {target:hit?.target,distance,center:point(u,v,distance),radius:judgmentRadius}
}

// No damage or vision changes here. Projecting the next frame runs this
// on a copy with concealed units excluded. Only combat creates warnings.
export function judgmentStep(g,p,elapsed,hidden){
  const from=p.age??j.spawn
  p.age=from+elapsed*1000
  if(!p.detonate){
    const hit=firstContact(g,p.u,p.origin,p.v,from,p.age,hidden)
    if(hit||p.age>=j.span-1e-6){
      if(hit)p.contact=hit.at
      const blast=hit?.blast??late.blast
      p.detonate=p.start+blast/1000
      p.center=point(p.origin,p.v,hit?slowed(blast,hit.at):judgmentReach)
    }
  }
  const age=Math.min(p.age,p.detonate?(p.detonate-p.start)*1000:j.span)
  const distance=p.contact==null?along(age):slowed(age,p.contact)
  p.x=p.origin.x+p.v.x*distance
  p.y=p.origin.y+p.v.y*distance
}
