import {dajiActions} from './assets/daji-actions.js'
import {dajiOrigins} from './assets/shot-origins.js'

const {soul,charm,hearts}=dajiActions,spells=[soul,charm,hearts]
export const soulDistance=soul.distance/1000,soulWidth=soul.width/2000,soulFront=soul.depth/2000
export const soulSpeed=soul.speed/1000,soulActive=soul.active/1000
export const soulLane={lo:-soulFront,hi:soulDistance+soulFront,width:soulWidth}
export const soulProgress=age=>Math.min(1,Math.max(0,age*soulSpeed/soulDistance))
// A target must be in cast range at release. Each later heart uses
// its own larger search circle, even when the first target has left.
export const charmReach=charm.reach/1000,heartReach=hearts.reach/1000,heartRadius=hearts.radius/1000
export const heartCount=hearts.count
export const heartSpeed=i=>spells[i].speed/1000
export const heartFront=i=>spells[i].depth/2000
export const heartLifetime=i=>spells[i].active/1000
export const dajiRecovery=spells.map(s=>s.recovery/1000)
export const dajiDuration=spells.map(s=>s.clip/1000)
export const dajiRelease=(slot,order=0)=>(spells[slot].release+order*hearts.interval)/1000

// Match palm contact and wrist extension to the two cast events. The
// ultimate already plays at the rate of the exported skeleton.
export function dajiPose(slot,age,clip){
  if(slot===2)return age
  const release=dajiRelease(slot),cue=dajiOrigins[slot][0][0]/clip.rate
  const length=(clip.rows.length-1)/clip.rate
  return age<=release?age*cue/release:
    cue+(age-release)*(length-cue)/(dajiDuration[slot]-release)
}
