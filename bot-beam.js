import {shape} from './aim.js'
import {beamActive,beamInterval,beamBehind,beamGap} from './beam.js'
import {dist,shieldTotal} from './kits.js'
import {canUseCommon,flashLanding} from './common.js'
import {exposed} from './bot-common.js'
import {clearLine} from './nav.js'
import {reactionTime,reacted} from './difficulty.js'
import {targetable} from './targeting.js'

const tracking=new WeakMap()

// Keep the cast direction until a bot has had time to observe the target.
// Store coordinates, never consult the current position for a past sample.
export function beamAim(g,u){
  const t=g.time,{reach}=shape(u.hero,2)
  let track=tracking.get(u)
  if(track?.start!==u.beamStart||track?.life!==u.life)track=null
  let target,best=-Infinity
  for(const e of g.heroes){
    if(e.team===u.team||!targetable(e,t)||e.invulnerable>t)continue
    const x=e.x-u.x,y=e.y-u.y,d=Math.hypot(x,y)
    if(!d||d>reach||g.concealed(e,u.team))continue
    // Follow the hero in the line of fire instead of snapping to a
    // closer bystander. Reacquire if the original target disappears.
    if(e===track?.target&&track.targetLife===e.life){target=e;break}
    const alignment=(x*u.face.x+y*u.face.y)/d
    if(alignment>best){best=alignment;target=e}
  }
  if(!target){tracking.delete(u);return}
  if(track?.target!==target||track.targetLife!==target.life){
    track={start:u.beamStart,life:u.life,target,targetLife:target.life,samples:[]}
    tracking.set(u,track)
  }
  const samples=track.samples
  samples.push({at:t,x:target.x-u.x,y:target.y-u.y})
  const cutoff=t-reactionTime(g,u)+1e-8
  while(samples.length>1&&samples[1].at<=cutoff)samples.shift()
  if(samples[0].at<=cutoff)return samples[0]
}

// Flash across the line or beyond the tip. A straight retreat can leave
// the landing point in exactly the same beam, even after a full blink.
function blink(g,u,a,reach,width){
  if(u.common!=='flash'||u.hp+shieldTotal(u,g.time)>u.max*.4||!canUseCommon(g,u))return false
  let best=-Infinity,aim
  const start=Math.atan2(a.face.y,a.face.x)
  for(let i=0;i<16;i++){
    const angle=start+i*Math.PI/8,v={x:Math.cos(angle),y:Math.sin(angle)}
    const p=flashLanding(u,v)
    if(!p||dist(p,u)<2.5||exposed(g,u,p))continue
    const gap=beamGap(a,p,reach,width)
    if(gap<.4)continue
    // Going beyond maximum reach is safe even if Angela turns.
    const score=gap+(dist(a,p)>reach+.2?4:0)+.25*(dist(u,u.spawn)-dist(p,u.spawn))
    if(score>best){best=score;aim=v}
  }
  if(!aim||!g.useCommon(u,aim))return false
  u.retreat=true
  return true
}

export function evadeBeam(g,u,dt){
  const a=g.heroes.find(e=>e.team!==u.team&&beamActive(e,g.time))
  if(!a||!a.hp||u.invulnerable>g.time||g.concealed(a,u.team)||!reacted(g,u,a,dt))return false
  const left=a.beam-beamInterval-g.time
  if(left<=0)return false
  const {reach,width}=shape(a.hero,2),gap=beamGap(a,u,reach,width)
  if(gap>.45)return false
  if(gap>0)return !u.recall
  if(blink(g,u,a,reach,width))return true
  const {x,y}=a.face,dx=u.x-a.x,dy=u.y-a.y
  const along=dx*x+dy*y,side=dy*x-dx*y
  // Head for the closest reachable edge. Cross behind the caster at
  // point-blank range, and prefer a path toward home on a tie.
  const exits=[
    {x:-y,y:x,d:width-side+.3},{x:y,y:-x,d:width+side+.3},
    {x,y,d:reach-along+.3},{x:-x,y:-y,d:along+beamBehind+.3}
  ]
  let best=Infinity,exit
  for(const v of exits){
    const seconds=v.d/g.walkSpeed(u,v)
    if(seconds>left)continue
    const end={x:u.x+v.x*v.d,y:u.y+v.y*v.d}
    const cost=seconds+.015*dist(end,u.spawn)
    if(cost>=best||!clearLine(u,end)||exposed(g,u,end))continue
    exit=v
    best=cost
  }
  if(!exit)return false
  g.walk(u,exit,dt,exit.d)
  return true
}
