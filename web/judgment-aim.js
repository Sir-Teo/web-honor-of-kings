import {arenaRadius,halberdInterrupt,halberdPoint} from './lu-bu.js'
import {judgmentGuide,judgmentReach,judgmentRadius,judgmentBlasts,judgmentLeaps,judgmentRelease} from './judgment.js'
import {thunderPoint} from './devara-motion.js'
import {castOrigin,previewWait} from './skill-buffer.js'
import {stridePaths} from './stride.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'

const range=judgmentReach+judgmentRadius
const frame=delay=>Math.ceil(delay*tickRate-1e-8)-1
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const inside=(p,hit)=>distance(p,hit.center)<=hit.radius

// Keep the travel clock relative to release. Only the walking samples
// include the wait for a dash, cast recovery or short control effect.
function motion(g,u,origin,wait,hidden){
  const leaps=judgmentLeaps(g,u,origin,hidden)
  const lead=u!==g.player||g.settings.leadAim
  if(!lead&&!leaps.length)return
  const start=Math.round(wait*tickRate)
  const steps=Array.from({length:frame(judgmentBlasts.at(-1))+1},(_,i)=>({n:start+i+1}))
  let paths=lead?stridePaths(g,u,origin,steps,range,e=>e.halberd||hidden(e)):undefined
  if(!leaps.length)return paths
  paths??=g.enemies(u,range,origin).filter(e=>!e.halberd&&!hidden(e)).map(e=>({e}))
  for(const e of leaps){
    const points=steps.map(({n})=>halberdPoint(e,advanceTime(g.time,n/tickRate)))
    paths.push({e,points})
  }
  return paths
}

export function judgmentPlan(g,u,v,hidden,launch){
  const wait=u===g.player?previewWait(g,1):0,origin=launch??castOrigin(u,1,g.time)??u
  const paths=motion(g,u,origin,wait,e=>hidden?.has(e))
  if(paths){
    const release=impactTime(g.time,wait+judgmentRelease)
    for(const {e} of paths){
      const interrupted=halberdInterrupt(g,u,e,release)
      if(!interrupted)continue
      // Thunderblaze moves before the knockup. A landing during
      // the dash checks that tick's position, even if the endpoint is safe.
      const dash=u.lightningDash
      const point=dash&&!(u.stun>impactTime(g.time,0))&&interrupted.at<=g.time+wait+1e-8?
        thunderPoint(dash.start,dash.end,dash.length,interrupted.at-dash.at):origin
      if(distance(point,interrupted.center)<=arenaRadius+1e-8)
        return {origin,interrupted,victims:[],trails:[]}
    }
  }
  const hit=judgmentGuide(g,u,v,hidden,origin,paths)
  const at=advanceTime(g.time,wait+hit.blast)
  const victims=[],trails=[]
  // Slowing the orb and taking the hit are separate events. An enemy
  // can leave after contact, or arrive after the last contact window.
  for(const path of paths??g.enemies(u,hit.radius,hit.center)){
    const e=paths?path.e:path
    if(hidden?.has(e)||e.kind==='tower'||e.kind==='base')continue
    const p=paths&&path.points?path.points[frame(hit.blast)]:e
    if(!p){
      // Contact can slow the orb before lift without dealing damage.
      // A later crossing can miss the hero and leave the orb at full speed.
      if(hit.target===e||inside(e,hit)||
         judgmentGuide(g,u,v,hidden,origin,paths.map(b=>b===path?{e}:b)).target===e){
        hit.dodges??=[]
        hit.dodges.push(e)
      }
      continue
    }
    const caught=inside(p,hit)
    if(caught)victims.push(e)
    if(p!==e&&(caught||hit.target===e||inside(e,hit)))trails.push({target:e,p,inside:caught})
  }
  return {...hit,origin,at,victims,trails}
}

// A closer body may shorten the flight. Test both blast times and a
// halfway lead against the same visible interceptors. Prefer a heading
// covering both a stop and continued movement, then the larger margin.
export function tapJudgment(g,u,target,direct,origin=castOrigin(u,1,g.time)??u){
  const wait=previewWait(g,1)
  const paths=motion(g,u,origin,wait,e=>g.concealed(e,u.team))
  const points=paths?.find(p=>p.e===target)?.points
  if(!points)return direct
  let best=direct,score=-Infinity
  function consider(v){
    const hit=judgmentGuide(g,u,v,null,origin,paths)
    const point=points[frame(hit.blast)]
    if(!point)return
    const miss=distance(point,hit.center)
    if(miss>hit.radius)return
    const stop=target.halberd?miss:distance(target,hit.center)
    const quality=stop<=hit.radius?hit.radius-Math.max(miss,stop):-miss
    if(quality>score+1e-8){best=v;score=quality}
  }
  consider(direct)
  for(const delay of judgmentBlasts){
    const p=points[frame(delay)]
    if(!p)continue
    for(const weight of [.5,1]){
      const x=target.x+(p.x-target.x)*weight-origin.x,y=target.y+(p.y-target.y)*weight-origin.y
      const d=Math.hypot(x,y)
      if(d>1e-8)consider({x:x/d,y:y/d,distance:d})
    }
  }
  return best
}
