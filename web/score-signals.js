import {advanceTime,secondsLeft} from './match-clock.js'
import {respawnSeconds} from './respawn.js'
import {maxRank} from './skill-order.js'
import {allyState} from './allies.js'
import {equippedSpell} from './common.js'
import {indexOf,items,wealth} from './equipment.js'
import {activeCooldown} from './item-effects.js'
import {manaShieldCooldown} from './magic-items.js'
import {curtainCooldown} from './weapons.js'
import {art} from './heroes.js'
import {rememberMessage} from './team-messages.js'
import {protectCount,sendSignal,signalCooling} from './signals.js'

const remaining=(g,end)=>secondsLeft(end,g.time)
export const estimate=(g,u)=>remaining(g,g.spellReports?.get(u))
export const ultimateEstimate=(g,u)=>remaining(g,g.ultimateReports?.get(u))
// Splendor and Moon Goddess share the same cooldown, including when
// upgraded mid-timer. Index estimates by effect, never by inventory slot.
const protections={
  moon:{ids:[1242,1239],duration:activeCooldown},
  curtain:{ids:[1127],duration:curtainCooldown},
  manaShield:{ids:[1227],duration:manaShieldCooldown}
}
const protectionKeys=new Map(Object.entries(protections).flatMap(([key,{ids}])=>ids.map(id=>[id,key])))
const reportFields={spell:'spellReports',ult:'ultimateReports',moon:'moonReports',
  curtain:'curtainReports',manaShield:'manaShieldReports'}
export function itemEstimate(g,u,id){
  const key=protectionKeys.get(id)
  return key&&g.winner===null&&u.team!==g.player.team?remaining(g,g[reportFields[key]]?.get(u)):0
}

// The prefab reuses unrelated badges for defensive equipment. Show the
// exact item that triggered, even after an upgrade, exchange or sale.
export function reportIcon(key){
  if(typeof key==='number')return items[indexOf(key)].icon
  return key==='teleport'?'assets/map-portal.png':'assets/report-'+key+'.png'
}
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

// Sample vision at the start of a local cast. Flash can cross a sight
// boundary and some skills break stealth before their effects are applied.
export function canWitness(g,u){
  const p=g.player
  return !g.practice&&!g.replay&&g.winner===null&&p.hp>0&&p.team!==u.team&&
    Math.hypot(p.x-u.x,p.y-u.y)<=14&&!g.concealed(u,p.team)
}

// Both the scoreboard and quick reports use public estimates. Snapshot
// level and equipment now so buying boots or leveling up cannot retime a cast.
function estimateCast(u,key){
  if(Object.hasOwn(protections,key)){
    // Prefer the upgrade when both versions are equipped.
    const {ids,duration}=protections[key]
    const id=ids.find(id=>u.bag.includes(indexOf(id)))
    if(!id)return
    const item=items[indexOf(id)]
    return {label:id===1242?'Moon Goddess':item.name,icon:id,duration}
  }
  if(key==='ult'){
    const rank=maxRank(u.level,2)
    if(!rank)return
    return {label:'Ultimate',icon:'ultimate',duration:u.hero.skills[2][1]-u.hero.cdStep[2]*(rank-1)}
  }
  const spell=equippedSpell(u)
  if(spell)return {label:spell.name,icon:u.common,duration:spell.cd}
}

function forgetCast(g,u,key){
  if(g.seenCasts)g.seenCasts=g.seenCasts.filter(c=>c.target!==u||c.key!==key)
}

export function witnessCast(g,u,key){
  const info=estimateCast(u,key)
  if(!info)return
  forgetCast(g,u,key)
  // One entry per effect and opponent. Nothing here starts a timer or
  // alters a bot's choice of target until the player actually reports it.
  const list=g.seenCasts??=[]
  list.unshift({...info,target:u,key,life:u.life,observer:g.player.life,at:g.time,until:advanceTime(g.time,4)})
}

function canReport(g){
  return !g.practice&&!g.replay&&g.winner===null&&g.player.hp>0&&!(g.shareReady>g.time)
}

function validCast(g,c){
  return c&&g.time<c.until&&c.target.hp>0&&c.life===c.target.life&&
    c.observer===g.player.life&&(c.key!=='spell'||c.target.common===c.icon)
}

export function recentCast(g){
  if(canReport(g))return g.seenCasts?.find(c=>validCast(g,c))
}

export function reportCast(g,c){
  if(!canReport(g)||!validCast(g,c)||!g.seenCasts?.includes(c))return false
  if(!publish(g,c.target,c.key,c))return false
  g.shareReady=advanceTime(g.time,1)
  return true
}

export function scoreSignal(g,u,key){
  // Protect is a live command with the same responders and shared
  // cooldown as the map. Tapping a portrait still just reports health.
  if(key==='protect'){
    if(!canReport(g)||!sendSignal(g,key,u))return false
    g.shareReady=advanceTime(g.time,1)
    return true
  }
  return publish(g,u,key)
}

function publish(g,u,key,observed){
  if(g.winner!==null||!g.heroes.includes(u))return false
  const ally=u.team===g.player.team,name=u.hero.name,who=(ally?'':'Enemy ')+name
  let message,icon,focus=false
  if(Object.hasOwn(reportFields,key)){
    const ult=key==='ult'
    if(ally){
      if(!ult&&key!=='spell')return false
      const spell=equippedSpell(u)
      if(!ult&&!spell)return false
      message=name+' · '+(ult?'Ultimate · '+ultimate(g,u):spell.name+' · '+spellStatus(g,u))
    }else{
      const info=observed||estimateCast(u,key)
      if(!info)return false
      forgetCast(g,u,key)
      const reports=g[reportFields[key]]??=new Map()
      const {label,duration}=info
      if(!observed&&remaining(g,reports.get(u))){
        reports.delete(u)
        if(g.focusCall?.source===key&&g.focusCall.target===u)g.focusCall=null
        message=name+' · '+label+' timer cleared'
      }else{
        reports.set(u,advanceTime(observed?.at??g.time,duration))
        icon=info.icon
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
  return u.hero&&u!==g.player&&u.team===g.player.team&&focusedEnemy(g,v)&&!(v.invulnerable>g.time)?4:0
}

// Preserve what the button offers, not the displayed second or health
// percentage. Enemy timer identity comes only from our own estimates.
export function scoreOffer(g,u,key){
  const ally=u.team===g.player.team
  const base=u.hero.id+':'+u.life+':'+Number(!!u.hp)+':'+key
  if(key==='protect')return ally&&u.hp&&g.player.hp?base+':'+g.player.life:undefined
  if(/^item[0-5]$/.test(key)){
    const index=u.bag[Number(key.at(-1))]
    if(index!=null)return base+':'+index
    return
  }
  if(!ally&&Object.hasOwn(reportFields,key)){
    const info=estimateCast(u,key)
    if(!info)return
    const end=g[reportFields[key]]?.get(u)
    return base+':'+info.label+':'+(remaining(g,end)?end:'')
  }
  return key==='spell'?base+':'+equippedSpell(u).name:base
}

// displayTable updates buttons in place. A held Clear must never become
// Report, even if the timer expires before the next scoreboard refresh.
export function bindScoreSignals(report,g,resume,beforeCommand){
  const board=report.querySelector('.pingBoards')
  let press
  function read(button,owner){
    if(!button||button.disabled)return
    const u=g.heroes[button.closest('[data-sender]').dataset.sender]
    return {button,u,owner,key:button.dataset.ping,offer:button.dataset.offer}
  }
  board.onpointerdown=e=>{
    if(e.button===0&&e.isPrimary)press=read(e.target.closest('[data-ping]'),e.pointerId)
  }
  board.onpointercancel=e=>{if(press?.owner===e.pointerId)press=null}
  board.onpointerup=e=>{
    if(press?.owner!==e.pointerId||e.button!==0)return
    if(press.button.contains(document.elementFromPoint(e.clientX,e.clientY)))press.up=e
    else press=null
  }
  board.onkeydown=e=>{
    if(!e.repeat&&(e.key===' '||e.key==='Enter'))press=read(e.target.closest('[data-ping]'),'keyboard')
  }
  board.onclick=e=>{
    const button=e.target.closest('[data-ping]')
    const start=e.detail||press?.owner==='keyboard'?press:read(button)
    press=null
    if(!start||start.button!==button||button.disabled||!report.contains(button)||e.detail&&!start.up)return
    if(beforeCommand&&!beforeCommand(start.up||e))return
    const {u,key,offer}=start
    if(offer&&button.dataset.offer===offer&&scoreOffer(g,u,key)===offer&&scoreSignal(g,u,key))resume()
  }
}

export function signalBoard(g){
  const cooling=signalCooling(g)||g.shareReady>g.time
  const side=team=>{
    const ally=team===g.player.team
    const rows=g.heroes.map((u,i)=>{
      if(u.team!==team)return ''
      const name=u.hero.name,spell=equippedSpell(u),status=spellStatus(g,u)
      const info=ally?allyState(g,u):null
      const gold=amount(u),ult=ally?ultimateStatus(info):''
      const portrait=!u.hp?'Revive '+(info?.seconds??respawnSeconds(u.deadUntil,g.time))+'s':ally?info.health+'% HP':'Focus'
      const shortUlt=info?.state==='reviving'?portrait:ult
      const send=(key,label,body,disabled=false)=>`<button data-ping="${key}" data-offer="${scoreOffer(g,u,key)??''}" title="${label}" aria-label="${label}"${disabled?' disabled':''}>${body}</button>`
      const icon=(src)=>`<img src="${src}" alt="">`
      const spellIcon=!ally&&estimate(g,u)?reportIcon(u.common):'assets/skills/common-'+u.common+'.png'
      const unavailable=!u.hp||!g.player.hp?'Down':cooling?'Wait':''
      const count=ally&&!unavailable?protectCount(g,u):0
      const statusText=unavailable||(count===1?'1 ally':count?count+' allies':'No allies')
      const protect=ally?send('protect','Protect '+name+' · '+statusText,
        '<strong>Protect</strong><small>'+statusText+'</small>',!!unavailable):''
      const spellLabel=ally?name+' · '+spell.name+' · '+status:estimate(g,u)?'Clear '+name+' '+spell.name+' estimate':'Report '+name+' used '+spell.name
      const left=ultimateEstimate(g,u)
      const ultLabel=left?'Clear '+name+' ultimate estimate':'Report '+name+' used ultimate'
      const enemyUlt=maxRank(u.level,2)
        ?send('ult',ultLabel,icon('assets/report-ultimate.png')+'<small>'+(left?'~'+left+'s':'Ult?')+'</small>')
        :'<small class="ultLocked">Lv. 4</small>'
      const gear=u.bag.map((index,j)=>{
        const item=items[index],key=!ally&&protectionKeys.get(item.id)
        const report=key&&estimateCast(u,key)
        if(!report||report.icon!==item.id||u.bag.indexOf(index)!==j)
          return send('item'+j,name+' · '+item.name,icon(item.icon))
        const left=itemEstimate(g,u,item.id),label=report.label
        const action=left?'Clear '+name+' '+label+' estimate':'Report '+name+' used '+label
        return send(key,action,icon(item.icon)+(left?'<b>~'+left+'</b>':'<b class="unmarked">?</b>'))
      }).join('')
      return `<div data-sender="${i}">
        ${send('hero',name+' · '+portrait,icon(art(u.hero))+'<span>'+name+'<small>'+portrait+'</small></span>')}
        ${send('spell',spellLabel,icon(spellIcon)+'<small>'+status+'</small>')}
        ${ally?send('ult',name+' · Ultimate · '+ult,'Ult<small>'+shortUlt+'</small>'):enemyUlt}
        ${send('gold',name+' · '+gold+' gold',gold+'<small>Gold</small>')}
        ${protect}
        <div class="pingGear">${gear||'—'}</div>
      </div>`
    }).join('')
    return `<section class="pingSide ${ally?'':'enemy'}"><header>${ally?'Allies':'Enemies'}<small>${ally?'Tap to share · Protect calls for backup':'Tap ? to report · Tap timer to clear'}</small></header>${rows}</section>`
  }
  return '<div class="pingBoards">'+side(g.player.team)+side(1-g.player.team)+'</div>'
}
