import {actives,moon,sky,blood,ice,spikes,dart} from './item-skills.js'
import {startDaybreak} from './daybreak.js'
import {startCountersiege} from './countersiege.js'
import {skyDuration} from './sky.js'
import {advanceTime} from './match-clock.js'
import {controlLock} from './control.js'
import {traceless} from './traceless.js'
import {activeCooldown} from './item-effects.js'
import {bloodFury,startImpact} from './defensive-actives.js'
import {open} from './nav.js'
import {clearControl} from './kits.js'
import {clearSlows} from './traits.js'
import {clearDread} from './garuda.js'
import {endRecall} from './wukong.js'
import {canMoonguard,moonguard} from './moonguard.js'
import {controlDuration} from './boots.js'

export {actives,selectActive} from './item-skills.js'

export function canUseActive(g,u){
  const id=u.activeItem,active=actives[id],t=g.time
  if(!active||u.teleport||!u.hp||g.winner!==null||u[active.ready]>t)return false
  return active===moon?canMoonguard(g,u):!controlLock(u,t,'item')
}

export function dispelProtection(u,t){
  const dome=u.activeItem===1157
  return {skyUntil:advanceTime(t,skyDuration),dome}
}

export function useActive(g,u){
  if(!canUseActive(g,u))return false
  const id=u.activeItem,active=actives[id],t=g.time
  if(active===moon)return moonguard(g,u)
  endRecall(u)
  u[active.ready]=advanceTime(t,activeCooldown)
  if(active===spikes)startCountersiege(g,u)
  else if(active===dart)traceless(u,t)
  else if(active===blood)bloodFury(g,u,id===1350)
  else if(active===ice)startImpact(g,u,id===1351)
  else if(active===sky){
    Object.assign(u,dispelProtection(u,t))
    u.skyAt=t
    u.skySeenAt=g.concealed(u,1-u.team)?null:t
    if(u.dome){
      clearDread(u);clearSlows(u);clearControl(u)
      u.skyLanding=u.wildLanding??{x:u.x,y:u.y}
      u.route=null
    }
  }else startDaybreak(u,t)
  return true
}

export function finishDome(u,t){
  if(!u.skyLanding||u.skyUntil>t)return
  if(!u.wildLanding&&!open(u.x,u.y))Object.assign(u,u.skyLanding)
  u.skyLanding=null
  u.route=null
}

export function maim(u,v,t,cause){
  if(!v.hero||!v.hp||u.maimReady>t||!(u.weapons?.has(11311)||u.weapons?.has(1157)))return
  if(!u.hero.skills.some(([name])=>name===cause))return
  u.maimReady=advanceTime(t,8)
  u.maimed={enemy:v,life:v.life,until:advanceTime(t,3)}
  if(!(v.indomitable>t)){
    v.maimSlow=advanceTime(t,3*controlDuration(v,t))
    v.maimRate=.1*(1+(u.level-1)/14)
  }
}
