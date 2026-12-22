import {secondsLeft} from './match-clock.js'
import {respawnSeconds} from './respawn.js'
import {maxRank} from './skill-order.js'
import {allyState} from './allies.js'
import {equippedSpell} from './common.js'
import {items,wealth} from './equipment.js'
import {art} from './heroes.js'
import {rememberMessage} from './team-messages.js'

const remaining=(g,end)=>secondsLeft(end,g.time)
export const estimate=(g,u)=>remaining(g,g.spellReports?.get(u))
export const ultimateEstimate=(g,u)=>remaining(g,g.ultimateReports?.get(u))
// The APK signal atlas lacks a Teleport badge. Use its portal map sprite.
export const reportIcon=key=>key==='teleport'?'assets/map-portal.png':'assets/report-'+key+'.png'
const amount=u=>wealth(u).toLocaleString('en-US')

export function ultimate(g,u){
  return ultimateStatus(allyState(g,u))
}

function ultimateStatus({state,seconds}){
  if(state==='reviving')return 'Revives here in '+seconds+'s'
  if(state==='dead')return 'Revive '+seconds+'s'
  if(state==='cooldown')return seconds+'s'
  return {locked:'Locked',active:'Active',mana:'Low MP',ready:'Ready'}[state]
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
  const spell=equippedSpell(u)
  let message,icon,focus=false
  if(key==='spell'||key==='ult'){
    const ult=key==='ult',rank=maxRank(u.level,2)
    if(!ult&&!spell)return false
    if(ally)message=name+' · '+(ult?'Ultimate · '+ultimate(g,u):spell.name+' · '+spellStatus(g,u))
    else{
      if(ult&&!rank)return false
      const reports=ult?(g.ultimateReports??=new Map()):(g.spellReports??=new Map())
      const label=ult?'Ultimate':spell.name
      if(remaining(g,reports.get(u))){
        reports.delete(u)
        if(g.focusCall?.source===key&&g.focusCall.target===u)g.focusCall=null
        message=name+' · '+label+' timer cleared'
      }else{
        const duration=ult?u.hero.skills[2][1]-u.hero.cdStep[2]*(rank-1):spell.cd
        reports.set(u,g.time+duration)
        icon=ult?'ultimate':u.common
        message=who+' used '+label
        focus=!!u.hp
      }
    }
  }else if(key==='hero'){
    if(!u.hp)message=who+' · Reviving in '+respawnSeconds(u.deadUntil,g.time)+'s'
    else if(ally)message=name+' · '+allyState(g,u).health+'% HP'
    else{message='Focus '+name;focus=true}
  }else if(key==='gold')message=who+' · '+amount(u)+' gold'
  else if(/^item[0-5]$/.test(key)){
    const item=items[u.bag[Number(key.at(-1))]]
    if(!item)return false
    message=who+' · '+item.name
  }else return false
  if(focus)g.focusCall={target:u,life:u.life,until:g.time+7,source:key}
  g.scoreMessage={text:message,icon,until:g.time+3}
  rememberMessage(g,message,icon?reportIcon(icon):art(u.hero))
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
      const name=u.hero.name,spell=equippedSpell(u),status=spellStatus(g,u)
      const info=ally?allyState(g,u):null
      const gold=amount(u),ult=ally?ultimateStatus(info):''
      const portrait=!u.hp?'Revive '+(info?.seconds??respawnSeconds(u.deadUntil,g.time))+'s':ally?info.health+'% HP':'Focus'
      const shortUlt=info?.state==='reviving'?portrait:ult
      const send=(key,label,body)=>`<button data-ping="${key}" title="${label}" aria-label="${label}">${body}</button>`
      const icon=(src)=>`<img src="${src}" alt="">`
      const spellIcon=!ally&&estimate(g,u)?reportIcon(u.common):'assets/skills/common-'+u.common+'.png'
      const spellLabel=ally?name+' · '+spell.name+' · '+status:estimate(g,u)?'Clear '+name+' '+spell.name+' estimate':'Report '+name+' used '+spell.name
      const left=ultimateEstimate(g,u)
      const ultLabel=left?'Clear '+name+' ultimate estimate':'Report '+name+' used ultimate'
      const enemyUlt=maxRank(u.level,2)
        ?send('ult',ultLabel,icon('assets/report-ultimate.png')+'<small>'+(left?'~'+left+'s':'Ult?')+'</small>')
        :'<small class="ultLocked">Lv. 4</small>'
      const gear=u.bag.map((index,j)=>send('item'+j,name+' · '+items[index].name,icon(items[index].icon))).join('')
      return `<div data-sender="${i}">
        ${send('hero',name+' · '+portrait,icon(art(u.hero))+'<span>'+name+'<small>'+portrait+'</small></span>')}
        ${send('spell',spellLabel,icon(spellIcon)+'<small>'+status+'</small>')}
        ${ally?send('ult',name+' · Ultimate · '+ult,'Ult<small>'+shortUlt+'</small>'):enemyUlt}
        ${send('gold',name+' · '+gold+' gold',gold+'<small>Gold</small>')}
        <div class="pingGear">${gear||'—'}</div>
      </div>`
    }).join('')
    return `<section class="pingSide ${ally?'':'enemy'}"><header>${ally?'Allies':'Enemies'}<small>${ally?'Tap to share status':'Spell or ult · Tap again to clear'}</small></header>${rows}</section>`
  }
  return '<div class="pingBoards">'+side(g.player.team)+side(1-g.player.team)+'</div>'
}
