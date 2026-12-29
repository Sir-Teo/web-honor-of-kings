import {advanceTime,tickRate} from './match-clock.js'
import {previewWait} from './skill-buffer.js'
import {strikeRoute,strikeCast} from './gao.js'
import {strikeFrames,strikePoint,strikeLaunch,strikeActive,strikeReach,strikeRetreat,strikeWidth,strikeFront,strikeTravel} from './gao-motion.js'
import {tempestPathWarning} from './tempest-contacts.js'
import {coversStrike} from './strike-shapes.js'
import {gaoOrigin} from './dash.js'
import {open} from './nav.js'
import {assistSweep} from './sweep-assist.js'

// Find possible headings on open ground. The box starts at the retreat
// point, then stays at the landing for the last scans. Express each
// interval relative to the cast position, including the negative rear.
const distance=strikeReach,corner=strikeWidth,limit=Math.atan2(corner,distance)
const reach=Math.hypot(distance+strikeFront,corner)
const steps=[]
for(let n=1,lo=-strikeRetreat;n/tickRate+1e-8<strikeLaunch+strikeActive;n++){
  const elapsed=n/tickRate-strikeLaunch
  if(elapsed< -1e-8)continue
  const x=-strikeRetreat+(distance+strikeRetreat)*Math.min(1,elapsed/strikeTravel)
  const queued=elapsed-1/tickRate+1e-8>=strikeTravel
  steps.push({n,lo,hi:x+strikeFront,width:corner,queued})
  if(!queued&&elapsed+1e-8>=strikeTravel)steps.push({n,lo:x,hi:x+strikeFront,width:corner,queued:true})
  lo=x
}

// The last movement scan schedules the stationary box with zero delay.
// Both scans run on the landing tick, on either side of Tempest movement.
export function strikeScans(t,dash,landed,wait){
  const frames=strikeFrames(t,dash,landed,wait)
  const i=frames.findIndex(f=>!f.queued&&f.at+1e-8>=dash.finish)
  if(i>=0)frames.splice(i+1,0,{...frames[i],origin:dash.end,hi:dash.front,queued:true})
  return frames
}

// A launch interrupts the next movement step. Once the stationary
// tail is scheduled, it keeps scanning even if Gao is then launched.
export function strikeStop(g,dash,hidden){
  const {u}=dash,start=dash.launch-strikeLaunch
  if(u!==g.player)return
  for(const job of g.queue){
    const cut=job.fn.field
    if(cut?.kind!=='tempest'||!cut.launch||hidden?.has(job.u))continue
    const path=tempestPathWarning(g,job,u,cut)
    if(!path)continue
    for(const f of path.frames){
      if(f.at+1e-8>=dash.finish)break
      const before=f.at<=start+1e-8
      const point=before?gaoOrigin(g,u,2,f.at-g.time):strikePoint(dash,f.at)
      if(u.untargetableUntil>f.at||!coversStrike(f,f.origin,f.v,point))continue
      if(u.indomitable>f.at||u.invulnerable>f.at||u.shroud>f.at)break
      let to=point
      for(let t=f.at;!before&&!open(to.x,to.y);){
        t-=1/tickRate
        if(t<=Math.max(start,g.time)+1e-8){to=dash.safe??dash.start;break}
        to=strikePoint(dash,t)
      }
      return {target:job.u,at:f.at,point,to,before}
    }
  }
}

export function assistStrike(g,u,target,direct,{lead,group,origin=u,wait=0}){
  if(!lead&&!group||!target?.hero||origin.x===target.x&&origin.y===target.y)return
  const start=advanceTime(g.time,wait/tickRate)
  function scans(dir){
    const dash=strikeCast(u,strikeRoute(origin,dir),start,0)
    if(strikeStop(g,dash))return []
    const frames=strikeScans(start,dash,false).map(area=>({area,at:area.at,p:area.point}))
    if(frames.length)frames[0].retreat=dash.origin
    return frames
  }
  // A physical block prevents both damage and the mark's stun.
  const guardUntil=e=>e.teleportGuards||g.practice?.guard.has(e)?Infinity:Math.max(e.immune||0,e.shroud||0)
  return assistSweep(g,u,target,direct,{lead,group,origin,wait,steps,corner,limit,distance,reach,scans,guardUntil})
}

export function tapStrike(g,target,direct,locked,origin,wait){
  const {leadAim:lead,groupAim}=g.settings,group=groupAim&&!locked
  if(!lead&&!group)return
  wait??=Math.round(previewWait(g,2)*tickRate)
  return assistStrike(g,g.player,target,direct,{lead,group,origin,wait})
}
