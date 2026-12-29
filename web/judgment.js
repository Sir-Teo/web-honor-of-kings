// AGE action times are milliseconds. Keep them in the same clock for
// live collision, the aim guide and interpolated field frames.
import {judgmentReach,judgmentRadius} from './devara-motion.js'
export {judgmentReach,judgmentRadius,judgmentCast,judgmentRelease} from './devara-motion.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {devaraActions} from './assets/devara-actions.js'
const {judgment:j}=devaraActions
export const judgmentSpeed=j.speed/1000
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
function firstContact(g,u,origin,v,from,to,hidden,paths,index){
  let found
  for(const w of windows){
    const start=Math.max(w.start,from),end=Math.min(w.end,to)
    if(start>end+1e-6)continue
    const front=along(end),back=along(start)
    for(const body of paths??g.enemies(u,front+w.r+1e-8,origin)){
      const e=paths?body.e:body
      if(e.kind==='tower'||e.kind==='base'||hidden?.has(e))continue
      const p=paths&&body.points?body.points[index]:e
      if(!p)continue
      const x=p.x-origin.x,y=p.y-origin.y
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

export const judgmentBlasts=[early.blast/1000,late.blast/1000]

export function judgmentGuide(g,u,v,hidden,origin=u,paths){
  let hit
  if(paths){
    // Match judgmentStep's swept circle against bodies at the start of
    // each combat tick. A new body can enter on the previous rear edge.
    let from=j.spawn
    for(let i=0;from<=late.end&&!hit;i++){
      const to=(i+1)*1000/tickRate
      hit=firstContact(g,u,origin,v,from,to,hidden,paths,i)
      from=to
    }
  }else hit=firstContact(g,u,origin,v,0,j.span,hidden)
  const distance=hit?slowed(hit.blast,hit.at):judgmentReach
  return {target:hit?.target,distance,center:point(origin,v,distance),radius:judgmentRadius,
    blast:(hit?.blast??late.blast)/1000}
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

// A hero in flight is absent from enemies(), but can still land in
// the orb's path. Only sample a visible leap, never a hidden destination.
export function judgmentLeaps(g,u,origin,hidden){
  const near=p=>Math.hypot(p.x-origin.x,p.y-origin.y)<=judgmentReach+judgmentRadius+1e-8
  return g.heroes.filter(e=>e.halberd&&e.team!==u.team&&e.hp&&!hidden(e)&&(near(e)||near(e.halberd.to)))
}

// Before interception a dodge can change both the blast point and its
// deadline. Each flight step sees committed moves before the tick's walk.
export function judgmentImpact(g,p,h,position){
  if(p.drawing||p.sourceLife!==p.u.life)return
  const point=at=>position&&!h.halberd?position(at):strikeDashPoint(g,h,at)
  let shot=p
  if(!p.center){
    shot={...p}
    const hidden=e=>e===h||g.concealed(e,h.team)
    const bodies=g.enemies(p.u,judgmentReach+judgmentRadius+1e-8,p.origin)
      .filter(e=>!e.halberd&&!strikeDash(e)&&!hidden(e))
    const fixed=bodies.length,moving=judgmentLeaps(g,p.u,p.origin,hidden)
    // A dash can start outside the static range check and cross the orb.
    for(const e of g.heroes)if(strikeDash(e)&&e.team!==p.u.team&&e.hp&&!hidden(e))moving.push(e)
    const scene={enemies:()=>bodies}
    for(let i=1;!shot.center&&i<=Math.ceil(judgmentFlight*tickRate);i++){
      const at=advanceTime(g.time,i/tickRate)
      bodies.length=fixed
      for(const e of moving){
        const body=strikeDashPoint(g,e,at)
        if(body&&!(e.untargetableUntil>at))bodies.push(body)
      }
      const defender=point(at)
      if(defender&&!(h.untargetableUntil>at))bodies.push(defender)
      judgmentStep(scene,shot,1/tickRate)
    }
  }
  const at=impactTime(g.time,shot.detonate-g.time)
  const target=point(at)
  if(!target||h.untargetableUntil>at)return
  const x=target.x-shot.center.x,y=target.y-shot.center.y
  if(x*x+y*y<=judgmentRadius**2)return at
}
