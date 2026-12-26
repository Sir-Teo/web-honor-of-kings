import {advanceTime} from './match-clock.js'
import {controlLock} from './control.js'
import {endRecall} from './wukong.js'
import {restore} from './kits.js'
import {canWitness,witnessCast} from './score-signals.js'
import {activeCooldown} from './item-effects.js'

export const moonDuration=1.5
const moonItem=u=>u.magicItems?.has(1242)?1242:u.magicItems?.has(1239)?1239:null
export const moonSpeed=(u,t)=>u.moonRise>t&&t>=u.moonUntil?.3*(u.moonRise-t):0

export function canMoonguard(g,u){
  const t=g.time,id=moonItem(u)
  if(!id||!u.hp||g.winner!==null||controlLock(u,t,'item',id)||u.moonReady>t||u.beam>t||
    u.chargingAt!=null||u.star?.returnAt>t||u.teleport||g.portal.channel?.u===u||u.rising>t||
    u.windup||u.flight||u.leap||u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||u.sweepDash||u.tempestDash||u.staffDash||u.strike||
    u.mechJump||u.claw||u.quake||u.hammerDash||u.halberd||u.halberdSlash||u.vault||u.oak||u.tremor||u.magma)return false
  return true
}

export function moonguard(g,u){
  if(!canMoonguard(g,u))return false
  const t=g.time,id=moonItem(u)
  if(canWitness(g,u))witnessCast(g,u,'moon')
  endRecall(u)
  u.moonReady=advanceTime(t,activeCooldown)
  // A team that first sees the gold pose midway through it cannot
  // reconstruct the start time from the owner's private equipment timer.
  u.moonSeenAt=g.concealed(u,1-u.team)?null:t
  u.moonUntil=advanceTime(t,moonDuration)
  u.invulnerable=Math.max(u.invulnerable||0,u.moonUntil)
  u.indomitable=Math.max(u.indomitable||0,u.moonUntil)
  u.busy=Math.max(u.busy||0,u.moonUntil)
  u.moving=false
  u.action='Idle'
  if(u===g.player)g.input.order=null
  if(id===1242){
    u.moonRise=advanceTime(u.moonUntil,2)
    u.moonHeal=(1000+u.magic)/2
  }
  return true
}

export function moonTick(g,u,dt){
  if(!u.hp||!u.moonRise)return
  // Only heal for the portion of this simulation step inside the recovery window.
  const elapsed=Math.min(u.moonRise,g.time)-Math.max(u.moonUntil,g.time-dt)
  if(elapsed>0)restore(g,u,u.moonHeal*elapsed,null,false)
  if(g.time>=u.moonRise)u.moonRise=0
}
