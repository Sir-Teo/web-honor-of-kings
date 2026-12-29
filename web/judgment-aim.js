import {halberdPoint} from './lu-bu.js'
import {judgmentGuide,judgmentReach,judgmentRadius,judgmentBlasts,judgmentLeaps,judgmentRelease} from './judgment.js'
import {thunderInterrupt} from './dash.js'
import {castOrigin,previewWait} from './skill-buffer.js'
import {stridePaths} from './stride.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'

const range=judgmentReach+judgmentRadius
const frame=delay=>Math.ceil(delay*tickRate-1e-8)-1
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const inside=(p,hit)=>distance(p,hit.center)<=hit.radius

// The orb clock starts on release. Enemy movement includes the wait for
// the cast, and a committed dash advances even with walking lead off.
function motion(g,u,origin,wait,hidden){
  const leaps=judgmentLeaps(g,u,origin,hidden)
  const lead=u!==g.player||g.settings.leadAim
  if(!lead&&!leaps.length&&!g.heroes.some(e=>e.team!==u.team&&strikeDash(e)))return
  const start=Math.round(wait*tickRate)
  const steps=Array.from({length:frame(judgmentBlasts.at(-1))+1},(_,i)=>{
    const n=start+i+1
    return {n,at:advanceTime(g.time,n/tickRate)}
  })
  let paths=stridePaths(g,u,origin,steps,range,e=>e.halberd||hidden(e),
    {lead,dash:strikeDashPoint,committed:strikeDash})
  if(!leaps.length)return paths
  paths??=g.enemies(u,range,origin).filter(e=>!e.halberd&&!hidden(e)).map(e=>({e}))
  for(const e of leaps){
    const points=steps.map(({at})=>halberdPoint(e,at))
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
      const interrupted=thunderInterrupt(g,u,e,origin,g.time+wait,release)
      if(interrupted)return {origin,interrupted,victims:[],trails:[]}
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
    if(p===e)continue
    // A vacated lane can also move the blast beyond the dash origin.
    // Only announce an escape if standing still would have taken the hit.
    const missed=!caught&&strikeDash(e)&&distance(e,origin)<=range&&inside(e,
      judgmentGuide(g,u,v,hidden,origin,paths.map(b=>b===path?{e}:b)))
    if(missed){
      hit.misses??=[]
      hit.misses.push({target:e,p})
    }
    if(caught||missed||hit.target===e||inside(e,hit))trails.push({target:e,p,inside:caught})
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
  // A buffered tap locks its bearing after the release tick's dash step.
  const start=wait&&strikeDash(target)?strikeDashPoint(g,target,advanceTime(g.time,wait)):target
  let best=direct,score=-Infinity
  function consider(v){
    const hit=judgmentGuide(g,u,v,null,origin,paths)
    const point=points[frame(hit.blast)]
    if(!point)return
    const miss=distance(point,hit.center)
    if(miss>hit.radius)return
    const stop=target.halberd||strikeDash(target)?miss:distance(target,hit.center)
    const quality=stop<=hit.radius?hit.radius-Math.max(miss,stop):-miss
    if(quality>score+1e-8){best=v;score=quality}
  }
  consider(direct)
  for(const delay of judgmentBlasts){
    const p=points[frame(delay)]
    if(!p)continue
    for(const weight of [.5,1]){
      const x=start.x+(p.x-start.x)*weight-origin.x,y=start.y+(p.y-start.y)*weight-origin.y
      const d=Math.hypot(x,y)
      if(d>1e-8)consider({x:x/d,y:y/d,distance:d})
    }
  }
  return best
}
