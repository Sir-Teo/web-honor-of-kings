import {gaoActions} from './assets/gao-actions.js'
import {slingOrigin} from './assets/shot-origins.js'

const {split,sling,strike}=gaoActions
export const splitRadius=split.radius/1000,splitStart=split.contact/1000,splitSelect=split.select/1000
export const slingRelease=sling.release/1000,slingDistance=sling.distance/1000
export const slingBox={radius:sling.width/2000,front:sling.depth/2000}
export const strikeReach=(strike.advance-strike.retreat)/1000,strikeRetreat=strike.retreat/1000
export const strikeWidth=strike.width/2000,strikeFront=strike.depth/1000
export const strikeLaunch=strike.dash/1000,strikeTravel=strike.travel/1000
export const gaoRecovery=[split,sling,strike].map(a=>a.recovery/1000)
export const gaoDuration=[split.clip,sling.clip,strike.dash,strike.clip-strike.dash].map(ms=>ms/1000)

// The hand socket was sampled on frame seven. Fit that frame to the
// release event, then finish the remaining frames on the action clock.
export function gaoCastElapsed(slot,age,clip){
  const duration=gaoDuration[slot],last=clip.rows.length-1
  const t=Math.max(0,Math.min(duration,age))
  if(slot!==1)return last*t/duration/clip.rate
  const frame=slingOrigin[0]
  return (t<slingRelease?frame*t/slingRelease:
    frame+(last-frame)*(t-slingRelease)/(duration-slingRelease))/clip.rate
}

export function strikePoint(p,t){
  const forward=t>=p.launch
  const a=forward?p.origin:p.start,b=forward?p.end:p.origin
  const progress=forward?(t-p.launch)/strikeTravel:
    ((t-p.launch)*1000+strike.dash-strike.start)/strike.lift
  const k=Math.max(0,Math.min(1,progress))
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k}
}
