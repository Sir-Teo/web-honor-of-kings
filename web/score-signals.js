import {allyState} from './allies.js'
import {commonSkills} from './common.js'
import {items,wealth} from './equipment.js'
import {art} from './heroes.js'

const remaining=(g,end)=>Math.max(0,Math.ceil((end||0)-g.time))
export const estimate=(g,u)=>remaining(g,g.spellReports?.get(u))
const amount=u=>wealth(u).toLocaleString('en-US')

function ultimate(g,u){
  const {state,seconds}=allyState(g,u)
  return {dead:'Revive '+seconds+'s',locked:'Locked',active:'Active',cooldown:seconds+'s',mana:'Low MP',ready:'Ready'}[state]
}

// Enemy cooldowns come only from the player's observation. Never read the
// opposing unit's commonReady, even when it is currently in vision.
export function spellStatus(g,u){
  if(u.team!==g.player.team){
    const left=estimate(g,u)
    return left?'~'+left+'s':'Used?'
  }
  const left=remaining(g,u.commonReady)
  return left?left+'s':'Ready'
}

export function scoreSignal(g,u,key){
  if(g.winner!==null||!g.heroes.includes(u))return false
  const ally=u.team===g.player.team,name=u.hero.name,who=(ally?'':'Enemy ')+name
  const spell=commonSkills[u.common]
  let message,focus=false
  if(key==='spell'){
    if(!spell)return false
    if(ally)message=name+' · '+spell.name+' · '+spellStatus(g,u)
    else if(estimate(g,u)){
      g.spellReports.delete(u)
      if(g.focusCall?.source==='spell'&&g.focusCall.target===u)g.focusCall=null
      message=name+' · Timer cleared'
    }else{
      g.spellReports??=new Map()
      g.spellReports.set(u,g.time+spell.cd)
      message=who+' used '+spell.name
      focus=!!u.hp
    }
  }else if(key==='ult'&&ally){
    message=name+' · Ultimate · '+ultimate(g,u)
  }else if(key==='hero'){
    if(!u.hp)message=who+' · Reviving in '+remaining(g,u.deadUntil)+'s'
    else if(ally)message=name+' · '+allyState(g,u).health+'% HP'
    else{message='Focus '+name;focus=true}
  }else if(key==='gold')message=who+' · '+amount(u)+' gold'
  else if(/^item[0-5]$/.test(key)){
    const item=items[u.bag[Number(key.at(-1))]]
    if(!item)return false
    message=who+' · '+item.name
  }else return false
  if(focus)g.focusCall={target:u,life:u.life,until:g.time+7,source:key}
  g.scoreMessage={text:message,until:g.time+3}
  return true
}

// Normal range and visibility checks run before this preference. A report
// cannot redirect movement orders, reveal a hidden position or survive death.
export function focusedEnemy(g,v){
  const call=g.focusCall
  return call?.target===v&&v.hp>0&&call.life===v.life&&call.until>g.time
}
export function focusBonus(g,u,v){
  return u.hero&&u!==g.player&&u.team===g.player.team&&focusedEnemy(g,v)?4:0
}

export function signalBoard(g){
  const side=team=>{
    const ally=team===g.player.team
    const rows=g.heroes.map((u,i)=>{
      if(u.team!==team)return ''
      const name=u.hero.name,spell=commonSkills[u.common],status=spellStatus(g,u)
      const portrait=!u.hp?'Revive '+remaining(g,u.deadUntil)+'s':ally?allyState(g,u).health+'% HP':'Focus'
      const send=(key,label,body)=>`<button data-ping="${key}" title="${label}" aria-label="${label}">${body}</button>`
      const icon=(src)=>`<img src="${src}" alt="">`
      const spellLabel=ally?name+' · '+spell.name+' · '+status:estimate(g,u)?'Clear '+name+' '+spell.name+' estimate':'Report '+name+' used '+spell.name
      const gear=u.bag.map((index,j)=>send('item'+j,name+' · '+items[index].name,icon(items[index].icon))).join('')
      return `<div data-sender="${i}">
        ${send('hero',name+' · '+portrait,icon(art(u.hero))+'<span>'+name+'<small>'+portrait+'</small></span>')}
        ${send('spell',spellLabel,icon('assets/skills/common-'+u.common+'.png')+'<small>'+status+'</small>')}
        ${ally?send('ult',name+' · Ultimate · '+ultimate(g,u),'Ult<small>'+ultimate(g,u)+'</small>'):''}
        ${send('gold',name+' · '+amount(u)+' gold',amount(u)+'<small>Gold</small>')}
        <div class="pingGear">${gear||'—'}</div>
      </div>`
    }).join('')
    return `<section class="pingSide ${ally?'':'enemy'}"><header>${ally?'Allies':'Enemies'}<small>${ally?'Tap to share status':'Tap spell to mark used · Tap again to clear'}</small></header>${rows}</section>`
  }
  return '<div class="pingBoards">'+side(g.player.team)+side(1-g.player.team)+'</div>'
}
