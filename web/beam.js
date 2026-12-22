// Blazing Brilliance's channel and shield start together. Cancelling the
// channel releases movement, but never refreshes or removes the shield.
import {angelaActions} from './assets/angela-actions.js'

const {beam}=angelaActions
export const beamDelay=beam.start/1000,beamInterval=beam.interval/1000
export const beamDuration=(beam.start+beam.duration)/1000,beamHits=beam.duration/beam.interval
export const beamCancel=beam.cancel/1000,beamOpening=beam.clips[0]/1000
export const beamReach=(beam.offset+beam.depth/2)/1000,beamWidth=beam.width/2000
export const beamBehind=(beam.depth/2-beam.offset)/1000
export const beamActive=(u,t)=>u.beam>t&&t+1e-8>=u.beamStart+beamDelay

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
  const end=u.beamStart+beamDuration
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

// Signed clearance from the damage strip, including its two ends.
export function beamGap(u,p,reach,width){
  const dx=p.x-u.x,dy=p.y-u.y,{x,y}=u.face
  const along=dx*x+dy*y
  return Math.max(-beamBehind-along,along-reach,Math.abs(dx*y-dy*x)-width)
}
