import {wukongActions} from './assets/wukong-actions.js'
import {structure,swingBox,axeExtension,meleeBox} from './melee-area.js'
import {meleeActions} from './assets/melee-actions.js'
import {actorFrames} from './assets/actor-frames.js'
import {attackBoundary,meleeLockExtra,weaponReach,criticalMultiplier,criticalStep} from './attack-limits.js'
import {isolatedMultiplier} from './kaizer.js'
import {chargeContact,chargeRecovery,chargeFrame} from './arthur-timing.js'
import {staffWindup,staffMark} from './wukong.js'
import {swingRelease} from './attack-motion.js'
import {swordFrame,swordSweep} from './kaizer-motion.js'
// The action event determines the hit time. Use the extension of each
// skinned weapon to choose the pose shown at that instant.
export const meleeTiming=meleeActions.timings
const contact={
  166:[chargeFrame,chargeFrame],105:[7,7,7],538:[5,6,9],
  // Atk3 reverses the staff between frames 8 and 9.
  167:[8,10,8],123:[9,10,9,9],
  114:[9,9,9],117:[8,9,14,9],
  153:[9,9,9],129:[9,9,9]
}

export function contactFraction(id,index,suit){
  const frame=id===193?swordFrame(index,suit):contact[id][index]
  const action='atk'+(index+1)+(id===193&&suit?'_suit':'')
  return frame/actorFrames[id][action]
}

export function prepareMelee(s,rate=.5/(s.u.busy-s.u.attackAt)){
  const u=s.u,id=u.hero.id
  if(id!==193&&!contact[id])return
  const suit=u.armorUntil>u.attackAt
  const index=s.hammer?2:u.action==='Atk4'?3:u.swing
  const pose=contactFraction(id,index,suit)
  const timing=s.hammer?meleeTiming.hammer:meleeTiming[id]
  // Valiant Charge and Wukong's staff have independent dash clocks.
  const staff=u.action.startsWith('Atk4_')
  const delay=staff?staffWindup:s.valiant?chargeContact:timing.contact/(1000*rate)
  if(!staff)u.busy=u.attackAt+(s.valiant?chargeRecovery:timing.recovery/(1000*rate))
  s.meleeAt=u.attackAt+delay
  s.reach=weaponReach(u,u.attackAt,!!s.hammer||u.hammer>u.attackAt)
  const yaw=swingRelease(u,s.meleeAt)
  if(yaw!=null){
    u.swingMotion.melee=true
    if(staff)u.swingMotion.walkAt=u.attackAt+wukongActions.staff.move/1000
    else u.swingMotion.releasePose=pose
    if(s.hammer)s.hammer.yaw=yaw
    if(s.v&&!s.valiant&&!s.hammer&&!structure(s.v)){
      s.arcYaw=yaw
      s.arcBox=swingBox(u,u.action,s.empowered)
      s.critMultiplier=criticalMultiplier(u)
    }
    if(id===129&&s.reach>u.hero.range){
      // Keep the targeted reach fixed even if Rage expires during windup.
      const distance=Math.hypot(s.v.x-u.x,s.v.y-u.y)
      u.swingMotion.axeExtension=Math.max(0,Math.min(s.reach,distance)-u.hero.range)
    }
    if(id===193){
      u.swingMotion.swordArmor=suit
      s.sweep=swordSweep(index,suit,yaw)
    }
    if(id===105){
      const punch=u.action==='Atk_Suit'?4:u.action==='Atk1_Suit'?3:index
      s.sweep={kind:'punch',index:punch,yaw}
    }
  }
}

// Only a previously selected target gets the outer radius. For a lunge,
// test the weapon from the landing, without counting the dash twice.
export const swingInReach=(s,origin=s.u,v=s.v)=>
  Math.hypot(origin.x-v.x,origin.y-v.y)<=attackBoundary(s.reach+meleeLockExtra)

export function swingActive({u,v,life,sourceLife},t){
  return u.hp>0&&u.life===sourceLife&&!(u.stun>t)&&v.hp>0&&v.life===life
}

export function meleeReady(s,t){
  const {u}=s
  if(!swingActive(s,t)){
    s.done=true
    return false
  }
  if(t+1e-8<s.meleeAt)return false
  if(!swingInReach(s)){
    s.done=true
    return false
  }
  const motion=u.swingMotion
  if(motion?.melee&&motion.contact===s.meleeAt)motion.landed=t
  return true
}

// Preview and resolve the same footprint. During a leap the attacker's
// current position differs from the weapon's origin at contact.
export function meleeNeighbors(g,s,origin=s.u){
  const {u,v}=s
  const box=s.arcBox??swingBox(u,u.action,s.empowered)
  return meleeBox(g,u,box,s.arcYaw,origin,axeExtension(u,s.reach)).filter(e=>e!==v)
}

export const isolatedPower=(s,others)=>s.swingPower*(s.critical?s.critMultiplier:1)*(others.length?1:isolatedMultiplier)

export function arcPower(s,target,t,charge){
  const step=criticalStep(s.u,target,charge)
  const mark=s.u.hero.id===167?staffMark(s.u,target,t):null
  const damage=s.swingPower*(step.critical?s.critMultiplier:1)+(mark?.damage||0)
  return {...step,damage,staffMark:mark}
}

// Resolve the group before the first kill changes levels or triggers gear.
// The primary already spent its critical step at windup. Each other body
// rolls once, but the attack, weapon charges and animation are shared.
export function meleeContacts(g,s){
  const {u}=s,others=meleeNeighbors(g,s)
  if(u.hero.id===193)s.damage=isolatedPower(s,others)
  if(!others.length)return
  const drain=s.drainGroup={min:Infinity}
  return others.map(target=>{
    const {critical,charge,damage,staffMark}=arcPower(s,target,g.time)
    u.critCharge=charge
    return {u,v:target,life:target.life,sourceLife:s.sourceLife,roll:s.roll,damage,critical,arcHit:true,
      staffMark,empowered:s.empowered,drainGroup:drain}
  })
}
