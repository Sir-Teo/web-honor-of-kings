import {actorFrames} from './assets/actor-frames.js'
import {lianPoActions} from './assets/lian-po-actions.js'

const {ram,magma,tremor}=lianPoActions
export const ramDistance=ram.distance/1000,ramTravel=ram.distance/ram.speed
export const ramWidth=ram.width/2000,ramDepth=ram.depth/2000
export const ramDuration=ram.duration/1000,ramRecovery=ram.recovery/1000
export const magmaRecovery=magma.recovery/1000,magmaContact=magma.contact/1000
export const magmaPull=magma.pull/1000
export const [magmaRadius,magmaMiddle,magmaCenter]=magma.radii.map(r=>r/1000)
export const contacts=tremor.contacts.map(t=>t/1000)
export const tremorRadius=tremor.radius/1000,tremorCenter=tremor.center/1000
export const tremorStart=tremor.start/1000,tremorTravel=tremor.travel/1000
export const tremorSpeed=tremor.speed/1000,tremorRecovery=tremor.recovery/1000
export const tremorReach=tremorTravel*tremorSpeed
const steer=tremor.steer.map(pair=>pair.map(t=>t/1000))

// Count only the portion of the step between the planted strikes.
export function steeringTime(age,dt){
  let seconds=0
  for(const [start,end] of steer)seconds+=Math.max(0,Math.min(end,age)-Math.max(start,age-dt))
  return seconds
}

// Fit the recorded wrist contacts to the three damage events.
export const tremorClip=tremor.clip/1000
const poses=[0,24/30,36/30,78/30,actorFrames[105].spell3_suit/30]
const times=[0,...contacts,tremorClip]
export function tremorPose(age){
  for(let i=1;i<times.length;i++)if(age<=times[i]){
    const t=(age-times[i-1])/(times[i]-times[i-1])
    return poses[i-1]+t*(poses[i]-poses[i-1])
  }
  return poses[poses.length-1]
}
