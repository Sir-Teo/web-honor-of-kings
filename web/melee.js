import {actorFrames} from './assets/actor-frames.js'
import {criticalMultiplier,criticalStep} from './attack-limits.js'
import {isolatedMultiplier} from './kaizer.js'
import {staffWindup,staffMark} from './wukong.js'
import {swingRelease} from './attack-motion.js'
import {swordFrame,swordSweep} from './kaizer-motion.js'
// Approximate first contact from forward extension and weapon velocity in
// each APK clip. Use the same stop frame as the attack pose.
const contact={
  166:[10,10],105:[7,7,7],538:[5,6,9],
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

export function prepareMelee(s){
  const u=s.u,id=u.hero.id
  if(id!==193&&!contact[id])return
  const suit=u.armorUntil>u.attackAt
  const index=u.action==='Atk4'?3:u.swing
  // Wukong's empowered staff clips play at 2.4x their native rate.
  const delay=u.action.startsWith('Atk4_')?staffWindup:contactFraction(id,index,suit)*(u.busy-u.attackAt)
  s.meleeAt=u.attackAt+delay
  s.reach=u.range
  const yaw=swingRelease(u,s.meleeAt)
  if(yaw!=null){
    u.swingMotion.melee=true
    if(s.v&&!s.valiant&&!s.hammer&&!structure(s.v)){
      s.arcYaw=yaw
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

export function meleeReady(s,t){
  const {u,v}=s
  if(!u.hp||u.life!==s.sourceLife||u.stun>t||!v.hp||v.life!==s.life){
    s.done=true
    return false
  }
  if(t+1e-8<s.meleeAt)return false
  // Allow a small step at the edge of attack range while the weapon falls.
  if(Math.hypot(u.x-v.x,u.y-v.y)>s.reach+.6){
    s.done=true
    return false
  }
  const motion=u.swingMotion
  if(motion?.melee&&motion.contact===s.meleeAt)motion.landed=t
  return true
}

// Keep a single aim and contact clock for the whole attack. The APK gives
// the weapon poses, not the server hit volume. Estimate a 120 degree arc
// within normal reach. Only the tracked target gets the .6 step allowance.
const structure=v=>v.kind==='tower'||v.kind==='base'
export function besideTarget(g,u,v,reach=u.range,yaw=Math.atan2(v.x-u.x,v.y-u.y)){
  const forwardX=Math.sin(yaw),forwardY=Math.cos(yaw)
  return g.enemies(u,reach).filter(e=>{
    if(e===v||structure(e))return false
    const x=e.x-u.x,y=e.y-u.y
    return x*forwardX+y*forwardY>=.5*Math.hypot(x,y)-1e-8&&!g.concealed(e,u.team)
  })
}

// Resolve the group before the first kill changes levels or triggers gear.
// The primary already spent its critical step at windup. Each other body
// rolls once, but the attack, weapon charges and animation are shared.
export function meleeContacts(g,s){
  const {u,v}=s
  const others=besideTarget(g,u,v,s.reach,s.arcYaw)
  const multiplier=s.critMultiplier
  if(u.hero.id===193)s.damage=s.swingPower*(s.critical?multiplier:1)*(others.length?1:isolatedMultiplier)
  if(!others.length)return
  const drain=s.drainGroup={min:Infinity}
  return others.map(target=>{
    const {critical,charge}=criticalStep(u,target)
    u.critCharge=charge
    const mark=u.hero.id===167?staffMark(u,target,g.time):null
    const damage=s.swingPower*(critical?multiplier:1)+(mark?.damage||0)
    return {u,v:target,life:target.life,sourceLife:s.sourceLife,roll:s.roll,damage,critical,arcHit:true,
      staffMark:mark,empowered:s.empowered,drainGroup:drain}
  })
}
