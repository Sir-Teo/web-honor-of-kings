import {advanceTime,tickRate} from './match-clock.js'
import {previewWait} from './skill-buffer.js'
import {strikeRoute,strikeCast} from './gao.js'
import {strikeFrames,strikeLaunch,strikeActive,strikeReach,strikeRetreat,strikeWidth,strikeFront,strikeTravel} from './gao-motion.js'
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
  steps.push({n,lo,hi:x+strikeFront,width:corner})
  lo=x
}

export function assistStrike(g,u,target,direct,{lead,group,origin=u,wait=0}){
  if(!lead&&!group||!target?.hero||origin.x===target.x&&origin.y===target.y)return
  const start=advanceTime(g.time,wait/tickRate)
  function scans(dir){
    const dash=strikeCast(u,strikeRoute(origin,dir),start,0)
    const frames=strikeFrames(start,dash,false).map(area=>({area,at:area.at,p:area.point}))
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
