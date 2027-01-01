import {riverActions} from './assets/river-actions.js'
import {advanceTime} from './match-clock.js'
import {combatNumber} from './combat-text.js'
import {recordFight} from './fight-stats.js'
import {castHammer} from './wuyan.js'
import {support} from './rewards.js'
import {castHalberd} from './lu-bu.js'
import {castIce} from './zhaojun.js'
// Remove the physical control state and its animation together. The per-target
// petrification cooldown is separate and survives cleansing.
export function clearControl(u){
  if(u.prisonUntil)u.prisonUntil=0
  u.charmEnd=u.fearUntil=u.stun=u.silence=u.frozen=u.launchedUntil=u.petrifiedUntil=0
}
export const shieldTotal=(v,t)=>(v.shield||0)+(v.lightUntil>t?v.lightShield:0)+(v.bloodUntil>t?v.furyShield:0)+(v.iceUntil>t?v.iceBarrier:0)+(v.manaShieldUntil>t?v.manaShield:0)+(v.rescueUntil>t?v.rescue:0)+(v.stormUntil>t?v.stormShield:0)
export function dist(a,b){
  const dx=b.x-a.x,dy=b.y-a.y
  return Math.sqrt(dx*dx+dy*dy)
}

// Keep the latest source on the affected unit. The three items refresh
// one timer and never multiply one another's healing reduction.
export function applyImperil(u,t,item){
  u.imperil=advanceTime(t,2.5)
  u.imperilItem=item
}

export function bloodlineBonus(u,hp=u.hp){
  return u.defenseItems?.has(1334)?.05*Math.floor((1-hp/u.max)*10+1e-8):0
}

export function recoveryRate(u,t,hp=u.hp){
  const bonus=u.replayBloodline??bloodlineBonus(u,hp)
  return (1+bonus)*(u.wounded>t?riverActions.wound.healing:u.imperil>t?.65:1)
}

export function restorePreview(u,amount,t){
  return Math.round(Math.min(u.max-u.hp,amount*recoveryRate(u,t)))
}

export function restore(g,u,n,source,active=true){
  if(!u.hp)return 0
  const before=u.hp
  u.hp=Math.min(u.max,u.hp+n*recoveryRate(u,g.time))
  const healed=u.hp-before
  if(source&&source!==u&&u.hero&&source.team===u.team){
    source.healing+=healed
    if(healed>0)recordFight(source,'healing',g.time)
  }
  if(active&&healed>=5&&u.hero&&(u===g.player||source===g.player))combatNumber(g,u,healed,'heal')
  if(active&&source)support(g,source,u,healed)
  return healed
}
const structure=e=>e.kind==='tower'||e.kind==='base'

export function castKit(g,u,i,{start,v,range,shift,hit,shield,color}){
  const at=shift(start,v,range)
  const area=(p,r)=>g.enemies(u,r,p).filter(e=>!structure(e))
  const bonus=u.bonus?.attack||0
  switch(u.hero.id){
    case 152:
      castIce(g,u,i,at,area,hit)
      break
    case 123:
      castHalberd(g,u,i,{start,at,v,hit,area,shield,restore,bonus,color})
      break
    case 117:
      castHammer(g,u,i,{center:at,v,area,hit})
      break
  }
}
