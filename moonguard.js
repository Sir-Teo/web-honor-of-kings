import {advanceTime} from './match-clock.js'
import {endRecall} from './wukong.js'
import {restore} from './kits.js'
import {activeCooldown} from './item-effects.js'

const moonItem=u=>u.magicItems?.has(1242)?1242:u.magicItems?.has(1239)?1239:null
export const moonSpeed=(u,t)=>u.moonRise>t&&t>=u.moonUntil?.3*(u.moonRise-t):0

export function moonguard(g,u){
  const t=g.time,id=moonItem(u)
  if(!id||!u.hp||g.winner!==null||u.moonReady>t||u.stun>t||u.silence>t||u.beam>t||
    u.chargingAt!=null||u.star?.returnAt>t||u.teleport||g.portal.channel?.u===u||u.rising>t||
    u.windup||u.flight||u.leap||u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||u.sweepDash||u.tempestDash||u.staffDash||u.strike||
    u.mechJump||u.quake||u.hammerDash||u.halberd||u.halberdSlash||u.vault||u.oak||u.tremor||u.magma)return false
  endRecall(u)
  u.moonReady=advanceTime(t,activeCooldown)
  u.moonUntil=advanceTime(t,1.5)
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
