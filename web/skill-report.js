import {skillCost} from './skill-mana.js'
import {secondsLeft} from './match-clock.js'
import {skillForm,reportTitle,nextRecast,resolveTiming} from './skill-form.js'
import {skillImage} from './heroes.js'
import {equippedSpell} from './common.js'
import {teamGold} from './economy.js'
import {shareStatus} from './team-messages.js'
import {actives} from './item-skills.js'
import {items,indexOf} from './equipment.js'
import {roamReadyAt} from './roaming.js'
import {nextGearReport} from './gear-report.js'

// Use the same clock as the live buttons. A recast remains available
// even though the underlying cast is already on cooldown.
export function skillReport(g,key){
  const u=g.player,t=g.time
  if(!u.hp||g.winner!==null||g.practice)return
  if(key==='b')return nextGearReport(g)
  if(key==='tab'){
    const totals=teamGold(g),gap=totals[u.team]-totals[1-u.team]
    const name='Team gold',amount=Math.abs(gap).toLocaleString('en-US')
    const state=gap>0?'Ahead by '+amount:gap<0?'Behind by '+amount:'Even'
    return {name,image:'assets/shop-coin.png',state,text:name+' · '+state}
  }
  if(typeof key!=='string'||key.length!==1)return
  let name,image,end,state
  const slot='qer'.indexOf(key)
  if(slot>=0){
    const form=skillForm(u,slot,t)
    name=reportTitle(u.hero,slot,form)
    image=skillImage(u.hero,slot,form)
    end=u.cd[slot]
    if(!u.ranks[slot])state='Locked'
    else if(form?.mode==='free')state=resolveTiming(g,slot)?.hint??'Free cast'
    else if(form?.mode||nextRecast(u,slot,t))state='Active'
    else if(!(end>t)&&u.mana<skillCost(u,slot))state='Low MP'
  }else if(key==='g'){
    const spell=equippedSpell(u)
    if(!spell)return
    name=spell.name
    image='assets/skills/common-'+u.common+'.png'
    end=u.commonReady
    if(u.teleport)state='Channeling'
  }else if(key==='n'||key==='y'){
    const roam=key==='y'
    const id=roam?u.roam?.id:u.activeItem
    const skill=roam?u.roam?.skill:actives[id]
    if(!skill)return
    name=skill.name
    image=items[indexOf(id)].icon
    end=roam?roamReadyAt(g,u):u[skill.ready]
    if(roam&&name==='Starburst'&&!secondsLeft(end,t))state='Ready ×'+(u.stars??2)
  }else if(key==='h'){
    name='Recovery'
    image='assets/skills/recovery.png'
    end=u.recoveryReady
  }else if(key==='t'&&u.hero.id===153){
    name='Shadow'
    image=skillImage(u.hero,3)
    end=u.shadowReady
  }else return
  const left=secondsLeft(end,t)
  state??=left?left+'s':'Ready'
  return {name,image,state,text:u.hero.name+' · '+name+' · '+state}
}

export function shareSkill(g,key){
  return shareStatus(g,skillReport(g,key))
}
