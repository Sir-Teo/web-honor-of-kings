import {controlLock} from './control.js'
import {traceless} from './item-effects.js'
import {bloodFury,startImpact} from './defensive-actives.js'
import {open} from './nav.js'
import {clearControl} from './kits.js'
import {clearSlows} from './traits.js'
import {clearDread} from './garuda.js'
import {endRecall} from './wukong.js'
import {moonguard} from './moonguard.js'

const moon={name:'Moonguard',ready:'moonReady',text:'Immune and unable to act for 1.5s'}
const sky={name:'Dispel',ready:'skyReady',text:'Reduce incoming damage for 3s'}
const bow={name:'Daybreak',ready:'bowReady',text:'Increase speed and ranged attack reach for 5s'}
const blood={name:'Blood Fury',ready:'bloodReady',text:'Convert health to a shield over 4s'}
const ice={name:'Impact',ready:'impactReady',text:'Slow and freeze nearby enemies after 0.75s'}
const spikes={name:'Countersiege',ready:'counterReady',text:'Reflect part of incoming damage for 3s'}
const dart={name:'Traceless',ready:'traceReady',text:'Enter stealth, move faster and recover HP'}
export const actives={1327:spikes,1161:dart,1328:blood,1350:blood,1341:ice,1351:ice,1239:moon,1242:moon,11311:sky,1157:sky,1141:bow,1156:bow}

export function selectActive(u,id){
  if(!actives[id]||!(u.magicItems?.has(id)||u.weapons?.has(id)||u.defenseItems?.has(id)))return false
  u.activeItem=id
  return true
}

export function useActive(g,u){
  const id=u.activeItem,active=actives[id],t=g.time
  if(!active||u.teleport||!u.hp||g.winner!==null||u[active.ready]>t||u.moonUntil>t)return false
  if(active===moon)return moonguard(g,u)
  if(controlLock(u,t,'item'))return false
  endRecall(u)
  u[active.ready]=t+75
  if(active===spikes)u.counterUntil=t+3
  else if(active===dart)traceless(u,t)
  else if(active===blood)bloodFury(g,u,id===1350)
  else if(active===ice)startImpact(g,u,id===1351)
  else if(active===sky){
    u.skyUntil=t+3
    u.dome=id===1157
    if(u.dome){
      clearDread(u);clearSlows(u);clearControl(u)
      u.skyLanding={x:u.x,y:u.y}
      u.route=null
    }
  }else{
    u.daybreakUntil=t+5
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
