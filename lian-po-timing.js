import {ramMotion} from './assets/ram-motion.js'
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

// The actions and the playable rig have different lengths. Align each
// contact first, then fit the recovery up to the final playable sample.
export const lianDurations=[ram.clip,magma.clip,tremor.clip].map(t=>t/1000)
const times=[
  [0,ramDuration,ramRecovery,lianDurations[0]],
  [0,magmaContact,lianDurations[1]],
  [0,...contacts,lianDurations[2]]
]
const poses=[
  [0,ramMotion.plant,ramMotion.brace,actorFrames[105].spell1],
  [0,30,actorFrames[105].spell2_suit],
  [0,24,36,78,actorFrames[105].spell3_suit]
]
export function lianPose(slot,age){
  const clock=times[slot],frames=poses[slot]
  for(let i=1;i<clock.length;i++)if(age<=clock[i]){
    const f=(Math.max(0,age)-clock[i-1])/(clock[i]-clock[i-1])
    return (frames[i-1]+f*(frames[i]-frames[i-1]))/30
  }
  return frames[frames.length-1]/30
}
