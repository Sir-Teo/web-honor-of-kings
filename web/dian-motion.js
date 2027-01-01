import {dianWeiActions} from './assets/dian-wei-actions.js'

const {outburst,fury,cleave}=dianWeiActions
export const dianDuration=[0,outburst.clip/1000,fury.clip/1000]
export const stompTime=outburst.contact/1000,stompRadius=outburst.radius/1000
export const stompShock=outburst.shock/1000,stompFracture=outburst.fracture/1000
export const leapReach=fury.reach/1000
export const leapStart=fury.start/1000,leapRetreat=fury.retreat/1000
export const leapTime=(fury.dash+fury.travel)/1000,leapOffset=fury.offset/1000
export const leapImpact=fury.impact/1000,leapHit=leapTime+fury.delay/1000
export const leapActive=fury.active/1000
export const leapWidth=fury.width/2000,leapDepth=fury.depth/2000
export const leapBox={lo:-leapDepth,hi:leapDepth,width:leapWidth}
export const leapForward=fury.forward/1000
const lift=fury.lift/1000,dash=fury.dash/1000

export const cleaveTime=cleave.contact/1000
export const cleaveActive=cleave.active/1000
export const cleaveRadius=cleave.radius/1000
export const cleaveForward=cleave.forward/1000
export const previewRush=dianWeiActions.rush/1000
export const previewSwing=cleave.clip/1000
export const stompWave=.4
export const dianFade=progress=>Math.min(1,2*(1-progress))
export const dianWave=progress=>.35+.65*Math.sqrt(progress)

// Both the simulation and the renderer sample the same committed path.
// The renderer cannot grant damage, Rage or the Fury buff by reaching it.
function along(a,b,f){
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}
}
export function dianPoint({start,end,from,until,back},t){
  if(t<=from)return start
  if(t>=until-1e-8)return end
  if(!back)return along(start,end,(t-from)/(until-from))
  const age=t-from+leapStart
  if(age<dash)return along(start,back,Math.min(1,(t-from)/lift))
  return along(back,end,(age-dash)/(leapTime-dash))
}

// The spinning Spell1 axe first reaches forward on frame 5. Keep this
// pose at contact for both the stationary and charging attacks.
export function cleaveElapsed(age,duration,clip,legacy=false){
  // Older 3D replays recorded the overhead Spell4 sweep.
  const hit=legacy?Math.min(.25,duration*.55):cleaveTime
  const contact=(legacy?18:5)/clip.rate
  const length=(clip.rows.length-1)/clip.rate
  if(age<hit)return Math.max(0,age)*contact/hit
  return contact+(length-contact)*Math.min(1,(age-hit)/(duration-hit))
}

// The left foot plants at frame 7 of Spell2 and frame 14 of Spell3.
// Preserve takeoff timing and fit recovery into the original clip length.
export function dianCastElapsed(slot,age,clip){
  if(slot===0)return age
  const launch=slot===2?leapStart:0
  if(age<=launch)return age
  const hit=slot===2?leapTime:stompTime
  const contact=(slot===2?14:7)/clip.rate
  const length=(clip.rows.length-1)/clip.rate
  if(age<hit)return launch+(contact-launch)*(age-launch)/(hit-launch)
  return contact+(length-contact)*Math.min(1,(age-hit)/(dianDuration[slot]-hit))
}
