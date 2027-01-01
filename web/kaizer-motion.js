// Match seconds. The same cues drive damage, the thrown blade and previews.
import {kaizerActions} from './assets/kaizer-actions.js'
import {destination,halberdPoint} from './lu-bu.js'
import {impactTime} from './match-clock.js'
import {contactPose} from './attack-motion.js'

const {brand,tempest,follow,warrior}=kaizerActions
export const warriorRecovery=warrior.recovery/1000,transformDelay=warrior.transform/1000
export const blastRadius=warrior.radius/1000,burnRadius=warrior.burnRadius/1000,burnInterval=warrior.interval/1000
// The global buff lasts eight seconds. The attached aura track has extra tail time.
export const armorDuration=warrior.duration/1000
export const brandRelease=brand.release/1000,brandRecovery=brand.recovery/1000
export const brandSpeed=brand.speed/1000,brandDistance=brand.distance/1000
export const brandBoxes=brand.width.map((w,i)=>({radius:w/2000,front:brand.front[i]/1000}))
// A held throw or a scheduled drill can cross either armor boundary.
export function brandReach(u,t,at=t){
  const armored=u.armorUntil>at||u.summoning>t&&u.summoning<=at
  return brandDistance+brandBoxes[Number(armored)].front
}
export const bounceSpeed=brand.bounceSpeed/1000,bounceRange=brand.radius/1000,brandHits=brand.hits
export const returnSpeed=brand.returnSpeed/1000,returnLifetime=brand.lifetime/1000

export const tempestSteps=tempest.steps.map(s=>({at:s.start/1000,duration:s.duration/1000,distance:s.distance/1000}))
export const tempestDistance=tempestSteps.reduce((sum,s)=>sum+s.distance,0)
export const tempestCuts=tempest.cuts.map(cuts=>cuts.map(c=>({
  at:c.at/1000,until:(c.at+c.duration)/1000,width:c.width/2000,depth:c.depth/2000,offset:c.offset/1000
})))
export const tempestZones=tempestCuts.map(([first,second])=>({
  reach:tempestDistance+second.offset+second.depth,width:first.width
}))
export const tempestSlash=tempestCuts[0][0].at,tempestLaunch=tempestCuts[0][1].at
export const tempestRecovery=tempest.recovery/1000,tempestWindow=tempest.window/1000
export const freeDistance=follow.distance/1000,stopShort=follow.offset.map(n=>n/1000)
export const followDash=follow.dash/1000,followContact=follow.contact/1000,followRecovery=follow.recovery/1000
export const contactFrame=armored=>armored?10:8
export const tempestPreviewDuration=remaining=>remaining?tempestRecovery:followRecovery
export function followTime(progress,suit,clip){
  const frames=clip.rows.length-1
  return contactPose(progress,followContact/followRecovery,contactFrame(suit)/frames)*frames/clip.rate
}

export const swordFrame=(index,suit)=>suit?[9,9,8,9][index]:[7,8,9,9][index]
export const swordSweep=(index,suit,yaw)=>({kind:suit?'armored':'cut',index,yaw})

// The particle tail outlives the short impact flash. Anchor it at the
// original strike position even if the attacker immediately moves away.
export function leaveSweep(game,unit,tip,sweep){
  game.effect('bladeSweep',tip,unit,null,.31).sweep=sweep
}

// Spell1 throws with Bip001 L Hand. Spell2 sweeps the Prop1 sword
// forward twice. Both motions have different key poses in armor.
// Preserve the full recovery at rest, even when a combo can interrupt it.
export function kaizerDuration(slot,armored){
  if(slot===2)return warrior.clip/1000
  return (slot?tempest:brand).clip[Number(!!armored)]/1000
}

export function kaizerCastTime(slot,armored,age,clip,duration=kaizerDuration(slot,armored)){
  const {rate,rows}=clip
  const end=(rows.length-1)/rate
  const release=slot===2?transformDelay:slot===0?brandRelease:tempestLaunch
  const contact=slot===2?transformDelay:(slot===0?(armored?3:5):(armored?18:13))/rate
  if(age>=release)return contact+(end-contact)*(age-release)/(duration-release)
  if(slot===2)return age
  if(slot===0)return contact*age/release
  const slash=(armored?4:5)/rate
  if(age<tempestSlash)return slash*age/tempestSlash
  // Ease between the two measured sword extensions.
  const p=(age-tempestSlash)/(release-tempestSlash)
  return slash+(contact-slash)*p*p*(3-2*p)
}

export function tempestPoint({from,mid,to,start,end},t){
  if(t+1e-8>=end)return to
  let f
  if(mid){
    const age=t-start,second=age>=tempestSteps[1].at
    const step=tempestSteps[Number(second)]
    if(second)from=mid
    else to=mid
    f=Math.min(1,Math.max(0,(age-step.at)/step.duration))
  }else{
    const a=Math.min(1,Math.max(0,(t-start)/followDash))
    f=a*a*(3-2*a)
  }
  return destination(from,{x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f})
}

// Blade Tempest moves before projectiles such as Earworm and Divine Judgment.
// An invalid dash ends at its current pose before the next movement.
export function projectilePoint(g,e,at){
  const dash=e.tempestDash
  if(!dash)return halberdPoint(e,at)
  if(dash.life!==e.life||e.action!==(dash.action??'Spell2_1')||e.stun>impactTime(g.time,0))return e
  return tempestPoint(dash,at)
}
