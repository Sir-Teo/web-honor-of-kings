import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {brandPoint,preDashPoint,projectilePoint} from './kaizer.js'
import {tickRate} from './match-clock.js'
import {clearLine} from './nav.js'
import {crossesRing} from './ground-route.js'
import {enemyRanges} from './tower-route.js'
import {dist} from './kits.js'
import {coversStrike} from './strike-shapes.js'
import {projectileStride,strideSamples,maxStrideSpeed,walkPending} from './stride.js'
import {sweepWindows,facing,margin} from './aim-windows.js'

export const sweepDash=(u,v)=>u.hero.id===538?strikeDash(v):v.tempestDash

// Strike moves before Tempest, except for its stationary tail. Both
// Cloudchaser strips run after movement. Ram and Thunderblaze scan in
// hero order. Use the same clock for a tap angle and a dragged guide.
export function sweepTargetPoint(g,u,v,at,area){
  if(u.hero.id===153)return area.queued?projectilePoint(g,v,at):preDashPoint(g,v,at)
  if(u.hero.id===538)return strikeDashPoint(g,v,at)
  return brandPoint(g,u,v,at)
}

// Score the first actual contact. A blocked pass spends this dash's
// chance to hit that hero, even if protection expires a tick later.
function catches(frames,{e,guard},points){
  for(let i=0;i<frames.length;i++){
    const {at,area}=frames[i]
    const point=points?points[i]:e
    if(!point||e.untargetableUntil>at||!coversStrike(area,area.origin,area.v,point))continue
    return !(e.invulnerable>at||guard>at||e.recall&&e.recall<at-1e-8)
  }
  return false
}

// This is a movement skill. Do not introduce a wall crossing, shift
// across a bank or spend an extra tick inside any enemy firing circle.
function safeTurn(origin,before,after,ranges,corner){
  const end=after.at(-1).p,original=before.at(-1).p
  if(dist(end,original)>corner||!clearLine(original,end)||
    clearLine(origin,original)&&!clearLine(origin,end))return false
  // Strike backs up before the first damaging frame. Include that leg
  // in the wall and tower checks without adding an extra contact.
  if(after[0].retreat){
    const a=before[0].retreat,b=after[0].retreat
    if(!clearLine(a,b)||clearLine(origin,a)&&!clearLine(origin,b)||
       clearLine(a,original)&&!clearLine(b,end))return false
    before=[{p:a},...before]
    after=[{p:b},...after]
  }
  for(const d of ranges)for(let n=0;n<after.length;n++){
    const from=n?after[n-1].p:origin,to=after[n].p
    const gap=dist(to,d)
    if(gap<=d.range&&gap+1e-8<dist(before[n].p,d))return false
    // Even when neither sample is in range, the warning can still
    // catch a short crossing between two simulation ticks.
    if(gap>d.range&&crossesRing(from,to,d)&&!crossesRing(n?before[n-1].p:origin,before[n].p,d))return false
  }
  return true
}

// A physical dash can still launch or slow a damage-immune hero.
const physicalGuard=e=>Math.max(e.shroud||0,Math.min(e.immune||0,e.indomitable||0))

export function assistSweep(g,u,target,direct,{lead,group,origin,wait,steps,corner,limit,distance,reach,scans,guardUntil=physicalGuard}){
  if(!target?.hero||!lead&&!group||!direct.x&&!direct.y)return
  const ticks=steps.at(-1).n
  const samples=wait?steps.map(s=>({n:s.n+wait})):steps
  const paths=[]
  for(const e of group?g.heroes:[target]){
    if(!e.hp||e.retired||e.returning||e.team===u.team||g.concealed(e,u.team))continue
    if(e.halberd||sweepDash(u,e)&&lead){
      const points=samples.map((s,i)=>sweepTargetPoint(g,u,e,g.time+s.n/tickRate,steps[i]))
      if(points.some(p=>p&&dist(p,origin)<=reach+1e-8))paths.push({e,points,guard:guardUntil(e)})
      continue
    }
    if(e.untargetableUntil>g.time||dist(e,origin)>reach+maxStrideSpeed*(ticks+wait)/tickRate)continue
    const track=lead&&projectileStride(g,u,e)
    const pending=track&&walkPending(g,e)
    if(dist(e,origin)>reach+(track?.speed??0)*(ticks+wait-(pending?0:1))/tickRate+1e-8)continue
    paths.push({e,guard:guardUntil(e),points:track&&strideSamples(e,track,samples,pending)})
  }
  const primary=paths.find(p=>p.e===target)
  if(!primary||!primary.points&&paths.length<2)return
  const before=scans(direct)
  // A fully blocked dash can lose the last trail sample. Never compare
  // two different scan timelines or steer away from an in-place cast.
  if(before.length!==steps.length)return
  const retain=!target.halberd&&!sweepDash(u,target)&&primary.points&&catches(before,primary)
  function score(frames){
    if(frames.length!==steps.length||!catches(frames,primary,primary.points)||retain&&!catches(frames,primary))return 0
    let count=1
    for(const p of paths)if(p!==primary&&catches(frames,p,p.points))count++
    return count
  }
  const initial=score(before)
  if(initial===paths.length)return
  const base=Math.atan2(direct.y,direct.x)
  const cuts=[-limit,limit]
  function boundaries(points){
    for(const span of sweepWindows(origin,steps,points))for(const angle of span){
      const a=Math.atan2(Math.sin(angle-base),Math.cos(angle-base))
      if(Math.abs(a)<limit)cuts.push(a)
    }
  }
  for(const {e,points} of paths)boundaries(points||steps.map(()=>e))
  if(retain)boundaries(steps.map(()=>target))
  cuts.sort((a,b)=>a-b)
  const ranges=enemyRanges(g,u).filter(d=>dist(origin,d)<=d.range+distance+corner)
  let best=initial,turn=Infinity,result
  // Keep the original heading on ties. Resist single-pixel grazes and
  // try the closer edge when the midpoint would cross into tower range.
  for(let i=1;i<cuts.length;i++){
    const low=cuts[i-1]+margin,high=cuts[i]-margin
    if(low>=high)continue
    const middle=(low+high)/2
    for(const offset of [middle,middle>0?low:high]){
      const dir=facing(base+offset),frames=scans(dir)
      const rank=score(frames)
      if(rank<=initial||rank<best||rank===best&&Math.abs(offset)>=turn||!safeTurn(origin,before,frames,ranges,corner))continue
      if(score(scans(facing(base+offset-margin)))<rank||score(scans(facing(base+offset+margin)))<rank)continue
      result=dir
      best=rank
      turn=Math.abs(offset)
      break
    }
  }
  return result
}
