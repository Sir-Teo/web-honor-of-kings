// Match times in seconds. The attack lock shortens at high attack speed.
export const stompTime=9/30
export const leapStart=3/30
export const leapTime=15/30
export const cleaveTime=duration=>Math.min(.25,duration*.55)
// Preview the first available follow-up with no attack speed modifiers.
export const rushLock=.65
export const previewSwing=.5
export const stompWave=.4
export const dianFade=progress=>Math.min(1,2*(1-progress))
export const dianWave=progress=>.35+.65*Math.sqrt(progress)

// Both the simulation and the renderer sample the same committed path.
// The renderer cannot grant damage, Rage or the Fury buff by reaching it.
export function dianPoint({start,end,from,until},t){
  if(t<=from)return start
  if(t>=until-1e-8)return end
  const f=(t-from)/(until-from)
  return {x:start.x+(end.x-start.x)*f,y:start.y+(end.y-start.y)*f}
}

// Spell4 crosses the forward axis on frame 18. Keep that pose on contact
// and fit the rising axe into the rest of the attack lock.
export function cleaveElapsed(age,duration,clip){
  const hit=cleaveTime(duration),contact=18/clip.rate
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
  return contact+(length-contact)*(age-hit)/(length-hit)
}
