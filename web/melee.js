import {staffWindup} from './wukong.js'
import {swingRelease} from './attack-motion.js'
import {swordFrame,swordSweep} from './kaizer-motion.js'
// Approximate first contact from forward extension and weapon velocity in
// each APK clip. Denominators count intervals between animation samples.
const contact={
  166:[10/47,10/47],105:[7/46,7/46,7/46],538:[5/53,6/56,9/53],
  // Atk3 reverses the staff between frames 8 and 9.
  167:[8/46,10/46,8/46],123:[9/43,10/43,9/39,9/43],
  114:[9/34,9/34,9/40],117:[8/39,9/39,14/41,9/39],
  153:[9/40,9/40,9/40],129:[9/31,9/40,9/34]
}
const armored=[46,58,57,57]

export function contactFraction(id,index,suit){
  return id===193?swordFrame(index,suit)/(suit?armored[index]:41):contact[id][index]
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
  if(t<s.meleeAt)return false
  // Allow a small step at the edge of attack range while the weapon falls.
  if(Math.hypot(u.x-v.x,u.y-v.y)>s.reach+.6){
    s.done=true
    return false
  }
  const motion=u.swingMotion
  if(motion?.melee&&motion.contact===s.meleeAt)motion.landed=t
  return true
}
