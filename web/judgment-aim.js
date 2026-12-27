import {judgmentGuide,judgmentReach,judgmentRadius,judgmentBlasts} from './judgment.js'
import {castOrigin,previewWait} from './skill-buffer.js'
import {stridePaths} from './stride.js'
import {advanceTime,tickRate} from './match-clock.js'

const range=judgmentReach+judgmentRadius
const frame=delay=>Math.ceil(delay*tickRate-1e-8)-1
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const inside=(p,hit)=>distance(p,hit.center)<=hit.radius

// Keep the travel clock relative to release. Only the walking samples
// include the wait for a dash, cast recovery or short control effect.
function motion(g,u,origin,wait,hidden){
  if(!g.settings.leadAim)return
  const start=Math.round(wait*tickRate)
  const steps=Array.from({length:frame(judgmentBlasts.at(-1))+1},(_,i)=>({n:start+i+1}))
  return stridePaths(g,u,origin,steps,range,hidden)
}

export function judgmentPlan(g,u,v,hidden){
  const wait=previewWait(g,1),origin=castOrigin(u,1,g.time)??u
  const paths=motion(g,u,origin,wait,e=>hidden?.has(e))
  const hit=judgmentGuide(g,u,v,hidden,origin,paths)
  const at=advanceTime(g.time,wait+hit.blast)
  const victims=[],trails=[]
  // Slowing the orb and taking the hit are separate events. An enemy
  // can leave after contact, or arrive after the last contact window.
  for(const path of paths??g.enemies(u,hit.radius,hit.center)){
    const e=paths?path.e:path
    if(hidden?.has(e)||e.kind==='tower'||e.kind==='base')continue
    const p=paths&&path.points?path.points[frame(hit.blast)]:e
    const caught=inside(p,hit)
    if(caught)victims.push(e)
    if(p!==e&&(caught||hit.target===e||inside(e,hit)))trails.push({target:e,p,inside:caught})
  }
  return {...hit,origin,at,victims,trails}
}

// A closer body may shorten the flight. Test both blast times and a
// halfway lead against the same visible interceptors. Prefer a heading
// covering both a stop and continued movement, then the larger margin.
export function tapJudgment(g,u,target,direct,queued){
  const origin=castOrigin(u,1,g.time)??u
  // A reservation fires before the movement pass of the unlocking tick.
  // A fresh tap comes between ticks and has no such extra stride.
  const wait=queued?1/tickRate:previewWait(g,1)
  const paths=motion(g,u,origin,wait,e=>g.concealed(e,u.team))
  const points=paths?.find(p=>p.e===target)?.points
  if(!points)return direct
  let best=direct,score=-Infinity
  function consider(v){
    const hit=judgmentGuide(g,u,v,null,origin,paths)
    const miss=distance(points[frame(hit.blast)],hit.center)
    if(miss>hit.radius)return
    const stop=distance(target,hit.center)
    const quality=stop<=hit.radius?hit.radius-Math.max(miss,stop):-miss
    if(quality>score+1e-8){best=v;score=quality}
  }
  consider(direct)
  for(const delay of judgmentBlasts){
    const p=points[frame(delay)]
    for(const weight of [.5,1]){
      const x=target.x+(p.x-target.x)*weight-origin.x,y=target.y+(p.y-target.y)*weight-origin.y
      const d=Math.hypot(x,y)
      if(d>1e-8)consider({x:x/d,y:y/d,distance:d})
    }
  }
  return best
}
