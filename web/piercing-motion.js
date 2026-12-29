import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {impactTime} from './match-clock.js'
import {turn,sweepWindows,margin,facing} from './aim-windows.js'
import {strikeRange,coversStrike} from './strike-shapes.js'
import {stridePaths,sweepFrames} from './stride.js'
import {oakScale} from './yu-timing.js'

const along=(origin,v,p)=>(p.x-origin.x)*v.x+(p.y-origin.y)*v.y

export function motionPlan(g,u,origin,shot,hidden,only,lead=true){
  const steps=sweepFrames(g.time,shot)
  const range=strikeRange(shot.area)+1e-8
  const paths=stridePaths(g,u,origin,steps,range,e=>only&&e!==only||hidden(e),
    {lead,dash:strikeDashPoint,committed:strikeDash,leaps:shot.oak})
  if(paths)return {t:g.time,origin,shot,steps,paths}
}

function intersect(plan,path,v,trails){
  const {origin,steps,shot,t}=plan,{e,points}=path
  if(!points){
    if(!coversStrike(shot.area,origin,v,e))return
    const d=along(origin,v,e)
    return {target:e,d,at:impactTime(t,shot.release-t+Math.max(0,d-shot.front)/shot.speed)}
  }
  let near
  for(const [i,p] of points.entries()){
    const area=steps[i]
    if(!p)continue
    if(coversStrike(area,origin,v,p)){
      if(trails&&e.hero)trails.push({target:e,p,inside:true})
      return {target:e,p,d:along(origin,v,p),at:area.at}
    }
    if(trails&&!near&&along(origin,v,p)<=area.hi)near=p
  }
  if(trails&&e.hero&&coversStrike(shot.area,origin,v,e)){
    if(e.halberd){
      const crossing=steps.findIndex(s=>coversStrike(s,origin,v,e))
      if(crossing>=0&&!points[crossing])trails.push({target:e,p:e,inside:false,dodged:true})
    }else trails.push({target:e,p:near??points.at(-1),inside:false})
  }
}

export function motionHits(plan,v,trails){
  const hits=[]
  for(const path of plan.paths){
    const hit=intersect(plan,path,v,trails)
    if(hit)hits.push(hit)
  }
  // A late side entry may be closer to the muzzle than earlier victims.
  // Within a tick Oak Bolt visits the nearest body first. Soul Impact
  // visits the same sweep in unit order, even after a turn with Flash.
  return hits.sort((a,b)=>a.at-b.at||(plan.shot.oak?a.d-b.d:0))
}

function spans(plan,path){
  return path.points?sweepWindows(plan.origin,plan.steps,path.points):
    sweepWindows(plan.origin,[plan.shot.area],[path.e])
}

// Prefer a heading which covers both a stop and a continued run. Never
// point the shot behind the caster just because a target is close enough
// to fit inside the entire launch box.
function single(plan,primary,direct,ranges,release){
  if(!primary.points||ranges.length===1&&ranges[0][1]-ranges[0][0]>=turn-1e-8)return direct
  const stopped=spans(plan,{e:release})
  let best,room=0,dot=-Infinity
  function consider(a,b){
    const width=b-a
    if(width<1e-8)return
    const v=width>=turn-1e-8?direct:facing((a+b)/2)
    const alignment=v.x*direct.x+v.y*direct.y
    if(width>room+1e-8||Math.abs(width-room)<1e-8&&alignment>dot){
      room=width
      dot=alignment
      best=v
    }
  }
  for(const [a,b] of ranges)for(const [x,y] of stopped)for(const shift of [-turn,0,turn]){
    const lo=Math.max(a,x+shift),hi=Math.min(b,y+shift)
    if(hi-lo>2*margin)consider(lo,hi)
  }
  if(!best)for(const [a,b] of ranges)consider(a,b)
  return best??direct
}

function score(plan,v,primary){
  let heroes=0,focus=0,total=0,prior=0
  for(const {target:e,at} of motionHits(plan,v)){
    if(e.recall>plan.t&&e.recall<at-1e-8)continue
    const value=plan.shot.oak?Math.round(100*oakScale(prior)):100
    prior++
    if(!e.hero||e.shroud>at||e.invulnerable>at||plan.shot.oak&&e.immune>at)continue
    heroes++
    total+=value
    if(e===primary.e)focus=value
  }
  return {heroes,focus,total}
}

const better=(a,b)=>a.heroes-b.heroes||a.focus-b.focus||a.total-b.total

export function interceptAim(plan,target,direct,group,allow,release=target){
  const primary=plan.paths.find(path=>path.e===target)
  if(!primary)return direct
  const ranges=spans(plan,primary)
  if(!ranges.length)return direct
  let base=single(plan,primary,direct,ranges,release)
  // Keep the original Flash destination on a tie. A safe turn needs
  // to gain a hit or preserve more power through a crossing soldier.
  if(allow&&base!==direct){
    const before=score(plan,direct,primary),after=score(plan,base,primary)
    if(after.focus<=before.focus||!allow(base))base=direct
  }
  if(!group||plan.paths.length===1)return base
  let best=score(plan,base,primary),result=base,room=0
  if(!best.focus&&!allow)return base
  const floor=Math.max(1,best.focus)
  const cuts=[]
  for(const path of plan.paths){
    if(!path.e.hero&&!plan.shot.oak)continue
    for(const [a,b] of path===primary?ranges:spans(plan,path)){
      cuts.push((a+turn)%turn,b%turn)
    }
  }
  cuts.sort((a,b)=>a-b)
  // An apparent gain from a near tie or grazing a soldier must survive
  // a small turn either way, with the locked hero's power intact.
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width<2*margin)continue
    const angle=cuts[i]+width/2,v=facing(angle)
    if(!intersect(plan,primary,v))continue
    const rank=score(plan,v,primary),gain=best.focus?better(rank,best):rank.focus
    if(rank.focus<floor||gain<0||!gain&&(result===base||width<=room))continue
    if(allow&&!allow(v))continue
    if([-margin,margin].some(offset=>{
      const side=score(plan,facing(angle+offset),primary)
      return side.focus<floor||better(side,rank)<0
    }))continue
    result=v
    best=rank
    room=width
  }
  return result
}
