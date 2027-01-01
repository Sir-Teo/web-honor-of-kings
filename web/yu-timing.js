import {consortYuActions} from './assets/consort-yu-actions.js'
import {effectRate} from './effect-values.js'
import {advanceTime} from './match-clock.js'

const {oak,vault,stats}=consortYuActions
export const oakRelease=oak.release/1000,oakLock=oak.recovery/1000,oakDuration=oak.duration/1000
// Travel is measured at the center of the box. The aim guide instead
// spans the rear edge on spawn through the front edge at maximum travel.
const spawn=oak.forward/1000,front=oak.depth/2000,distance=oak.distance/1000
export const oakPath={spawn,front,distance,reach:spawn+distance+front,radius:oak.width/2000,
  delay:oak.delay/1000,speed:oak.speed/1000,height:oak.height/1000}
export const oakLane={lo:spawn-front,hi:oakPath.reach,width:oakPath.radius}
export const oakScale=count=>Math.max(.4,1-.15*count)
export const vaultSpeedBonus=rank=>effectRate(stats.vaultSpeed,rank)
export const vaultHasteDelay=vault.haste/1000,vaultHasteDuration=stats.vaultSpeed.duration/1000
export const vaultSlow=stats.vaultSlow.base/10000,vaultSlowDuration=stats.vaultSlow.duration/1000
export const windsMove=rank=>effectRate(stats.winds,rank)
// The APK gives the base and total-attack ratio. Keep the estimated
// level bonus separate from the ordinary per-skill-rank growth field.
export function dryadPower(level,attack){
  const bolt=stats.dryadBolt
  return bolt.base+Math.round(bolt.base*(level-1)/14)+bolt.attack/10000*attack
}
export const dryadSlow=level=>effectRate(stats.dryadSlow,level-1)
export const dryadDuration=stats.dryadSlow.duration/1000

// Forecast on a copy or apply on the first tick to reach the effect.
// The buff's lifetime starts on the action clock, before touchdown.
export function applyVaultHaste(u,cast){
  u.vaultSpeed=advanceTime(cast.start,vaultHasteDelay+vaultHasteDuration)
  u.vaultBoost=cast.boost
  return u
}
export const vaultContact=vault.contact/1000,vaultLanding=vault.landing/1000
const takeoff=vault.takeoff/1000,arrival=vault.arrival/1000,retreat=vault.retreat/1000
const phase=(t,start,end)=>Math.max(0,Math.min(1,(t-start)/(end-start)))
export const vaultApproach=t=>phase(t,takeoff,arrival)
export const vaultReturn=t=>phase(t,retreat,vaultLanding)
// A tier starts child actions during the flip. Each child creates its
// projectile and starts moving after its own delay, even in a shared tick.
export const vaultFlights=vault.volleys.map(tier=>tier.map(({at,bolt})=>{
  const b=vault.bolts[bolt]
  return {release:(at+b.delay)/1000,speed:b.speed/1000,lifetime:b.active/1000,
    forward:b.forward/1000,side:b.side/1000,front:b.depth/2000,bend:b.bend/1000,rise:b.rise/1000}
}))

// Show a full-range six-bolt cast in the hero viewer. The second ray
// burst is 0.2 s after impact and fades over the next 0.5 s.
export const vaultReach=stats.reach/1000
// Allow a four-unit Flash during the approach, measured from takeoff.
export const vaultTracks=(from,p)=>Math.hypot(from.x-p.x,from.y-p.y)<=vaultReach+4
export const vaultPreview=vaultFlights.at(-1).map(b=>{
  const distance=Math.hypot(vaultReach*vaultReturn(b.release)-b.forward,b.side)
  return {...b,duration:(distance-b.front)/b.speed}
})
export const vaultPreviewEnd=Math.max(...vaultPreview.map(b=>b.release+b.duration))+.7

// Animation time in seconds. Preserve the bow drop at frame 30, the
// ultimate's contact at frame 9 and the landing at frame 36. Fit the
// airborne poses to the return, then play the recovery at native speed.
export const oakPose=t=>t<=oakRelease?t/oakRelease:
  1+1.5*phase(t,oakRelease,oakDuration)
export const vaultDuration=vaultLanding+(50-36)/30
export const vaultPose=t=>t<vaultContact?t:t<vaultLanding?
  vaultContact+(36/30-vaultContact)*phase(t,vaultContact,vaultLanding):
  36/30+t-vaultLanding
