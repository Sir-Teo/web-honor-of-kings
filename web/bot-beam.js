import {beamReach,beamActive,beamGap,beamHits,pulsesLeft,threateningPulses,pulseAt} from './beam.js'
import {dist,shieldTotal} from './kits.js'
import {canUseCommon,flashLanding} from './common.js'
import {exposed} from './bot-common.js'
import {beamExit} from './beam-danger.js'
import {walkBudget} from './ground-danger.js'
import {flashThreat} from './flash-danger.js'
import {reactionTime,reacted} from './difficulty.js'
import {incomingFire} from './team-aid.js'
import {targetable} from './targeting.js'

const tracking=new WeakMap()

// Keep the cast direction until a bot has had time to observe the target.
// Store coordinates, never consult the current position for a past sample.
export function beamAim(g,u){
  if(u.beamShot?.fixed&&u.beamShot.start===u.beamStart)return
  const t=g.time
  let track=tracking.get(u)
  if(track?.start!==u.beamStart||track?.life!==u.life)track=null
  let target,best=-Infinity
  for(const e of g.heroes){
    if(e.team===u.team||!targetable(e,t)||e.invulnerable>t)continue
    const x=e.x-u.x,y=e.y-u.y,d=Math.hypot(x,y)
    if(!d||d>beamReach||g.concealed(e,u.team))continue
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
function blink(g,u,a,count,exit,dt){
  if(u.common!=='flash'||u.hp+shieldTotal(u,g.time)>u.max*.4||!canUseCommon(g,u))return false
  // A safe exit before the beam ends can still take a hit on the way.
  // Keep Flash when a normal step clears the strip by the next pulse.
  if(exit){
    const at=pulseAt(a,g.time,beamHits-count)
    const d=Math.min(exit.d,walkBudget(g,u,exit,at,dt))
    if(beamGap(a,{x:u.x+exit.x*d,y:u.y+exit.y*d})>1e-8)return false
  }
  if(count===1&&incomingFire(g,u).hpLoss<u.hp)return false
  let best=-Infinity,aim
  const start=Math.atan2(a.face.y,a.face.x)
  for(let i=0;i<16;i++){
    const angle=start+i*Math.PI/8,v={x:Math.cos(angle),y:Math.sin(angle)}
    const p=flashLanding(u,v)
    if(!p||dist(p,u)<2.5||exposed(g,u,p))continue
    const gap=beamGap(a,p)
    if(gap<.4)continue
    // Going beyond maximum reach is safe even if Angela turns.
    const score=gap+(dist(a,p)>beamReach+.2?4:0)+.25*(dist(u,u.spawn)-dist(p,u.spawn))
    if(score>best&&flashThreat(g,p,u)?.clear!==false){best=score;aim=v}
  }
  if(!aim||!g.useCommon(u,aim))return false
  u.retreat=true
  return true
}

export function evadeBeam(g,u,dt){
  const a=g.heroes.find(e=>e.team!==u.team&&beamActive(e,g.time))
  if(!a||!a.hp||u.invulnerable>g.time||g.concealed(a,u.team)||!reacted(g,u,a.beamShot??a,dt))return false
  const count=pulsesLeft(a,g.time)
  if(!count)return false
  const gap=beamGap(a,u)
  if(gap>.45||gap<=0&&!threateningPulses(a,u,g.time))return false
  // Once clear, finish the sidestep instead of waiting motionless at
  // the edge for the rest of the channel. Let an unthreatened Recall run.
  if(gap>0&&u.recall)return false
  const exit=beamExit(g,u,a,pulseAt(a,g.time,beamHits-1)-g.time)
  if(gap<=0&&blink(g,u,a,count,exit,dt))return true
  if(!exit)return false
  g.walk(u,exit,dt,exit.d)
  return true
}
