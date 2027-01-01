// Blazing Brilliance's channel and shield start together. Cancelling the
// channel releases movement, but never refreshes or removes the shield.
import {advanceTime,impactTime} from './match-clock.js'
import {angelaActions} from './assets/angela-actions.js'

const {beam}=angelaActions
export const beamDelay=beam.start/1000,beamInterval=beam.interval/1000
export const beamDuration=beam.shield.duration/1000,beamHits=beam.duration/beam.interval
export const beamCancel=beam.cancel/1000,beamOpening=beam.clips[0]/1000
export const beamReach=(beam.offset+beam.depth/2)/1000,beamWidth=beam.width/2000
export const beamBehind=(beam.depth/2-beam.offset)/1000
export const beamActive=(u,t)=>u.beam>t&&t+1e-8>=u.beamStart+beamDelay

// Match the release tick used by controlLock for queued casts.
export const beamInterrupted=(u,t)=>u.stun>t+1e-8||u.silence>t+1e-8

// Each contact uses its own offset from the cast. At 30 Hz the 250 ms
// interval alternates eight and seven ticks. Rounding the interval once
// would move the end of the damaging strip several frames too late.
export const pulseDelay=i=>beamDelay+i*beamInterval
export const pulseAt=(u,t,i)=>impactTime(t,u.beamStart+pulseDelay(i)-t)
export function pulsesLeft(u,t){
  if(!(u.beam>t)||u.beamStart==null||!u.hp||u.retired)return 0
  const done=Math.floor((t-u.beamStart-beamDelay+1e-8)/beamInterval)+1
  return Math.max(0,beamHits-Math.max(0,done))
}

// Spell3_1, six Spell3_2 segments and Spell3_3. The last loop is longer.
export const beamClips=beam.clips.map((ms,i)=>({
  start:beam.clips.slice(0,i).reduce((a,b)=>a+b,0)/1000,duration:ms/1000
}))
export const beamEnding=beamClips.at(-1).duration
export function beamPose(age,length){
  for(let i=1;i<beamClips.length-1;i++){
    const {start,duration}=beamClips[i]
    if(age<start+duration-1e-8)return Math.max(0,age-start)*length/duration
  }
  return length
}

export function beamGuard(u,t){
  return u.hero?.id===142&&u.shield>0&&u.shieldUntil>t&&
    Math.abs(u.shieldUntil-u.beamStart-beamDuration)<1e-5
}

export function beamRemaining(u,t){
  const left=u.beam-t,window=beamDuration-beamCancel
  return left>1e-8&&left<=window+1e-8?Math.min(1,left/window):0
}

// Match time is accumulated in 1/30 s increments. Expire before combat
// resolves on the boundary, including after an early Stop.
export function expireBeam(u,t){
  if(u.beamStart==null)return
  const end=advanceTime(u.beamStart,beamDuration)
  if(!(t+1e-8>=end))return
  if(u.beam===end){
    u.beam=0
    u.beamEnd=end
    u.walkFrom=end
    if(u.busy===end)u.busy=t
  }
  if(u.shieldUntil===end){
    u.shield=0
    u.shieldUntil=0
    if(u.indomitable===end)u.indomitable=Math.max(u.preBeamImmunity||0,u.purifyUntil||0)
  }
}

// Beam steering is capped at half a turn per second. Forecasts call
// this on their own facing, after resolving that tick's pulse.
export function turnBeam(u,aim,dt){
  if(!aim||!aim.x&&!aim.y)return
  const from=Math.atan2(u.face.y,u.face.x),angle=Math.atan2(aim.y,aim.x)-from
  const turn=Math.atan2(Math.sin(angle),Math.cos(angle))
  const heading=from+Math.sign(turn)*Math.min(Math.abs(turn),dt*Math.PI)
  u.face={x:Math.cos(heading),y:Math.sin(heading)}
}

// Signed clearance from the damage strip, including its two ends.
export function beamGap(u,p,reach=beamReach,width=beamWidth){
  const dx=p.x-u.x,dy=p.y-u.y,{x,y}=u.face
  const along=dx*x+dy*y
  return Math.max(-beamBehind-along,along-reach,Math.abs(dx*y-dy*x)-width)
}

// If Recall completes before the first exposed pulse the strip will
// miss. Otherwise that pulse can interrupt Recall and the rest follow.
export function threateningPulses(a,u,t){
  const count=pulsesLeft(a,t)
  if(!count||beamGap(a,u)>0)return 0
  let shroud=u.shroud
  for(let i=beamHits-count;i<beamHits;i++){
    const at=pulseAt(a,t,i)
    if(u.recall&&u.recall<at-1e-8)return 0
    if(u.invulnerable>at||u.untargetableUntil>at)continue
    if(u.recall&&shroud>at){shroud=0;continue}
    return count
  }
  return 0
}
