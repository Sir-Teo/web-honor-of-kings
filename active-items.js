import {actives,moon,sky,blood,ice,spikes,dart} from './item-skills.js'
import {advanceTime} from './match-clock.js'
import {controlLock} from './control.js'
import {activeCooldown,traceless} from './item-effects.js'
import {bloodFury,startImpact} from './defensive-actives.js'
import {open} from './nav.js'
import {clearControl} from './kits.js'
import {clearSlows} from './traits.js'
import {clearDread} from './garuda.js'
import {endRecall} from './wukong.js'
import {moonguard} from './moonguard.js'

export {actives,selectActive} from './item-skills.js'

export function useActive(g,u){
  const id=u.activeItem,active=actives[id],t=g.time
  if(!active||u.teleport||!u.hp||g.winner!==null||u[active.ready]>t||u.moonUntil>t)return false
  if(active===moon)return moonguard(g,u)
  if(controlLock(u,t,'item'))return false
  endRecall(u)
  u[active.ready]=advanceTime(t,activeCooldown)
  if(active===spikes)u.counterUntil=advanceTime(t,3)
  else if(active===dart)traceless(u,t)
  else if(active===blood)bloodFury(g,u,id===1350)
  else if(active===ice)startImpact(g,u,id===1351)
  else if(active===sky){
    u.skyUntil=advanceTime(t,3)
    u.dome=id===1157
    if(u.dome){
      clearDread(u);clearSlows(u);clearControl(u)
      u.skyLanding={x:u.x,y:u.y}
      u.route=null
    }
  }else{
    u.daybreakUntil=advanceTime(t,5)
    u.sunpool=id===1156
  }
  return true
}

export function finishDome(u,t){
  if(!u.skyLanding||u.skyUntil>t)return
  if(!open(u.x,u.y))Object.assign(u,u.skyLanding)
  u.skyLanding=null
  u.route=null
}

export function maim(u,v,t,cause){
  if(!v.hero||!v.hp||u.maimReady>t||!(u.weapons?.has(11311)||u.weapons?.has(1157)))return
  if(!u.hero.skills.some(([name])=>name===cause))return
  u.maimReady=t+8
  u.maimed={enemy:v,life:v.life,until:t+3}
  if(!(v.indomitable>t)){
    v.maimSlow=t+3
    v.maimRate=.1*(1+(u.level-1)/14)
  }
}
