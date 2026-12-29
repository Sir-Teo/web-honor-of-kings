import {beamDelay,beamGap,beamReach,beamWidth} from './beam.js'
import {previewWait} from './skill-buffer.js'
import {blastPoint} from './stride.js'
import {projectilePoint} from './kaizer-motion.js'
import {impactTime} from './match-clock.js'

// A tap sets the initial facing only. Steering from the stick or mouse
// remains in control of the channel after release.
export function tapBeam(g,u,target,direct,locked,origin=u){
  if(g.concealed(target,u.team))return direct
  const delay=previewWait(g,2)+beamDelay
  const at=impactTime(g.time,delay)
  const point=e=>!g.settings.leadAim?e:e.tempestDash?projectilePoint(g,e,at):blastPoint(g,u,e,delay)
  const end=g.settings.leadAim&&target.tempestDash&&projectilePoint(g,target,target.tempestDash.end)
  const first=point(target),others=[]
  if(!locked&&g.settings.groupAim){
    for(const e of g.heroes){
      if(e===target||e.team===u.team||!e.hp||e.retired||g.concealed(e,u.team)||
        e.untargetableUntil>at||e.invulnerable>at||e.teleportGuards||g.practice?.guard.has(e))continue
      const p=point(e)
      if(Math.hypot(p.x-origin.x,p.y-origin.y)<=beamReach+beamWidth)others.push(p)
    }
  }
  if(first===target&&!others.length)return direct

  // Prefer covering both a stop and the predicted first hit. Among
  // equally safe headings, catch more heroes and leave room at the edges.
  let best=direct,score=-Infinity
  function consider(face){
    const source={x:origin.x,y:origin.y,face}
    if(beamGap(source,first)>0)return
    const side=p=>Math.abs((p.x-origin.x)*face.y-(p.y-origin.y)*face.x)
    const stop=beamGap(source,target)<=0
    let offset=stop?Math.max(side(first),side(target)):side(first)
    let extra=0
    for(const p of others)if(beamGap(source,p)<=0){
      extra++
      offset=Math.max(offset,side(p))
    }
    // The first pulse can catch the gap between Tempest steps. Keep
    // its direct hit while also covering the longer stationary tail.
    const tail=end&&beamGap(source,end)<=0
    if(tail)offset=Math.max(offset,side(end))
    const quality=(tail?2*others.length+2:0)+(stop?others.length+1:0)+extra-offset/(2*beamWidth)
    if(quality>score+1e-8){best=face;score=quality}
  }
  // A ray through the midpoint puts two bodies at equal lateral
  // distances even when they stand at different ranges.
  function between(a,b,group=false){
    const x=(a.x+b.x)/2-origin.x,y=(a.y+b.y)/2-origin.y,distance=Math.hypot(x,y)
    if(distance>1e-8&&(!group||x*direct.x+y*direct.y>0))consider({x:x/distance,y:y/distance,distance})
  }
  if(direct.x||direct.y)consider(direct)
  if(first!==target){
    between(first,target)
    between(first,first)
  }
  if(end){between(first,end);between(end,end)}
  for(const p of others){
    between(first,p,true)
    if(first!==target)between(target,p,true)
  }
  return best
}
