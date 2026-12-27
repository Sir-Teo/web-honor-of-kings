import {ramDistance,ramDepth,ramWidth,ramDuration,ramTravel} from './lian-po-timing.js'
import {sweepPoint,sweepStrip} from './dash-sweep.js'
import {advanceTime,tickRate} from './match-clock.js'
import {dashLanding,clearLine} from './nav.js'
import {enemyRanges} from './tower-route.js'
import {dist} from './kits.js'
import {coversStrike} from './strike-shapes.js'
import {projectileStride,strideSamples,maxStrideSpeed} from './stride.js'
import {sweepWindows,facing,margin} from './aim-windows.js'

const ticks=Math.ceil(ramDuration*tickRate-1e-8)
const corner=Math.hypot(ramDepth,ramWidth)
const limit=Math.atan2(ramWidth,ramDistance-ramDepth)

// A straight sweep supplies possible angles. Always test them again with
// the actual terrain and stationary tail, just as the release guide does.
const steps=Array.from({length:ticks},(_,i)=>{
  const forward=n=>ramDistance*Math.min(1,n/(tickRate*ramTravel))
  return {n:i+1,lo:forward(i)-ramDepth,hi:forward(i+1)+ramDepth,width:ramWidth}
})

export function ramPath(origin,dir,start){
  const wave={p:origin,end:origin,r:ramWidth,start}
  return {wave,dir,to:dashLanding(origin,dir,ramDistance),end:start+ramDuration,travel:ramTravel,depth:ramDepth}
}

export function ramScans(dash,time,until,wait=0){
  const frames=[]
  let from=dash.wave.end
  for(let n=wait+1;n<=until;n++){
    const at=advanceTime(time,n/tickRate),p=sweepPoint(dash,at)
    frames[n]={at,n,p,area:sweepStrip(dash,from,p)}
    if(at+1e-8>=dash.end)break
    from=p
  }
  return frames
}

// Score the first actual contact. A blocked pass spends this dash's
// chance to hit that hero, even if protection expires a tick later.
function catches(frames,e,points){
  for(let i=0;i<ticks;i++){
    const {at,area}=frames[i+1]
    if(e.untargetableUntil>at||!coversStrike(area,area.origin,area.v,points?.[i]??e))continue
    return !(e.invulnerable>at||e.shroud>at||e.immune>at&&e.indomitable>at||e.recall&&e.recall<at-1e-8)
  }
  return false
}

// This is a movement skill. Do not introduce a wall crossing, shift
// across a bank or spend an extra tick inside any enemy firing circle.
function safeTurn(origin,before,after,ranges){
  const end=after[ticks].p,original=before[ticks].p
  if(dist(end,original)>corner||!clearLine(original,end)||
    clearLine(origin,original)&&!clearLine(origin,end))return false
  for(const d of ranges)for(let n=1;n<=ticks;n++){
    const gap=dist(after[n].p,d)
    if(gap<=d.range&&gap+1e-8<dist(before[n].p,d))return false
  }
  return true
}

export function assistRam(g,u,target,direct,{lead,group,origin=u,wait=0}){
  if(!target?.hero||!lead&&!group||!direct.x&&!direct.y)return
  const start=advanceTime(g.time,wait/tickRate)
  const samples=wait?steps.map(s=>({n:s.n+wait})):steps
  const reach=Math.hypot(ramDistance+ramDepth,ramWidth)
  const paths=[]
  for(const e of group?g.heroes:[target]){
    if(!e.hp||e.retired||e.team===u.team||e.untargetableUntil>g.time||
      dist(e,origin)>reach+maxStrideSpeed*(ticks+wait)/tickRate||g.concealed(e,u.team))continue
    const track=lead&&projectileStride(g,u,e)
    if(dist(e,origin)>reach+(track?.speed??0)*(ticks+wait-1)/tickRate+1e-8)continue
    paths.push({e,points:track&&strideSamples(e,track,samples)})
  }
  const primary=paths.find(p=>p.e===target)
  if(!primary||!primary.points&&paths.length<2)return
  const scans=v=>ramScans(ramPath(origin,v,start),start,ticks)
  const before=scans(direct)
  const retain=primary.points&&catches(before,target)
  function score(frames){
    if(!catches(frames,target,primary.points)||retain&&!catches(frames,target))return 0
    let count=1
    for(const p of paths)if(p!==primary&&catches(frames,p.e,p.points))count++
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
  const ranges=enemyRanges(g,u).filter(d=>dist(origin,d)<=d.range+ramDistance+corner)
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
      if(rank<=initial||rank<best||rank===best&&Math.abs(offset)>=turn||!safeTurn(origin,before,frames,ranges))continue
      if(score(scans(facing(base+offset-margin)))<rank||score(scans(facing(base+offset+margin)))<rank)continue
      result=dir
      best=rank
      turn=Math.abs(offset)
      break
    }
  }
  return result
}
