import {fork} from './unit.js'
import {thunderRange} from './devara-motion.js'
import {protectingWinds} from './slow-status.js'
import {applyVaultHaste} from './yu-timing.js'
import {hammerPoint} from './wuyan.js'
import {impactTime} from './match-clock.js'

// Spells that can keep a tap through their last locked step.
// Blade Tempest's follow-up is itself an attack.
export function bufferedCast(u,t){
  return u.beam>t&&u.beamShot&&u.beamShot.start===u.beamStart&&u.beamShot.life===u.life||
    u.star?.returning&&u.star.returnAt>t&&u.star.life===u.life||
    u.hammerDash||u.lightningDash||u.tempestDash?.cast||u.vault||u.oak||
    u.sweepDash&&(u.sweepDash===u.cloudStrike||u.sweepDash.attackPose)||
    u.skillRecoveryAt!=null&&(u.claw||u.shotReady>0&&u.shotReady<=u.busy)
}

// Aim the follow-up from the end of the cast. Observers stay in the
// current scene and the cast still owns movement and projectile releases.
export function attackScene(g){
  const u=g.player
  if(!bufferedCast(u,g.time)||u.stun>g.time||u.moonUntil>g.time)return g
  // After landing, Starburn keeps its recast window while Cloudchaser
  // can already have a different destination and release time.
  const returning=u.star?.returning?u.star:null
  // Furious Advance ends on the first visible interception. The vault
  // takes its first airborne step before player input on that same tick.
  const contact=u.sweepDash?.attackPose?.(g,u)
  const landing=contact?contact.point:u.hammerDash?hammerPoint(u,g.time,Infinity):
    returning?.origin??u.lightningDash?.end??u.vault?.origin??u.tempestDash?.to??u.sweepDash?.to
  const scene=Object.create(g)
  // The actor copy has the future pose. Gold sharing and simultaneous
  // hit order still use the hero in the live roster.
  scene.livePlayer=u
  // A lock belongs to the current frame. Projecting beyond lock range
  // must not clear the live selection or allow an empty lunge.
  if(g.input?.lock)scene.canLock=(...args)=>g.canLock(...args)
  scene.player=Object.assign(fork(u),landing,{
    hammerDash:null,lightningDash:null,tempestDash:null,vault:null,oak:null,
    // Claw is mobile. A fixed draw lets the first step through at
    // release, even when the attack itself still has to wait.
    beam:0,star:returning?null:u.star,shotReady:0,claw:null,sweepDash:null,
    walkFrom:u.claw?u.walkFrom:returning?.returnAt??u.oak?.release??u.sweepDash?.end??(u.shotReady||u.busy)
  })
  if(contact){
    scene.player.busy=scene.player.walkFrom=contact.at
    scene.player.leapSpeed=contact.haste
  }
  // Vaulting Shot's speed bonus applies to the first basic attack.
  // The number of bolts in flight stays fixed at takeoff.
  if(u.vault)applyVaultHaste(scene.player,u.vault)
  // Include a guaranteed extra bolt in Last Hit only if the queued
  // buff can fire before the attack. Never spend the live effect here.
  const buff=g.input?.bufferedSkill
  if(u.hero?.id===174&&buff?.instant&&buff.i===1&&buff.life===u.life){
    const time=impactTime(g.time,Math.max(scene.player.walkFrom,u.silence||0)-g.time)
    if(time<=buff.until+1e-8&&time<=impactTime(g.time,u.busy-g.time))protectingWinds({time},scene.player)
  }
  // Don't reserve an empowered attack if its range boost will already
  // be gone on the first playable tick after the dash.
  if(u.hammerDash&&u.hammer<=impactTime(g.time,u.busy-g.time))scene.player.hammer=0
  if(u.lightningDash){
    const at=impactTime(g.time,u.busy-g.time)
    if(u.legacyUntil<=at)scene.player.legacyUntil=0
    scene.player.range=thunderRange(u,at)
  }
  return scene
}
