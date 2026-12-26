import {lowHealth} from './allies.js'
import {tenthsLeft} from './match-clock.js'
import {respawnClock,respawnProgress,awaitingSpawn,routeOrder} from './respawn.js'
import {routeTimes} from './map-route.js'
import {reviveDelay} from './sanctuary.js'

// The field stays live while browsing. Report actual incoming damage, so
// spending HP or trading away an HP item won't trigger a combat warning.
export function shopState(g){
  const {player:p,time:t,input}=g
  if(!p.hp){
    const ratio=p.sanctuary?Math.min(1,Math.max(0,(p.deadUntil-t)/reviveDelay)):respawnProgress(p,t)
    return {kind:'down',health:respawnClock(p,t),activity:p.sanctuary?'Reviving':'Respawn',ratio}
  }
  const ratio=Math.min(1,p.hp/p.max)
  const health=Math.min(100,Math.ceil(100*p.hp/p.max))+'% HP'
  const hit=g.incoming?.at(-1)
  const channel=p.teleport||(g.portal?.channel?.u===p&&g.portal.channel)
  const hurt=hit&&hit.at+2>t+1e-8
  const low=lowHealth(p)
  const kind=hurt?'hit':low?'low':'alive'
  let activity
  if(channel)activity='Teleport '+tenthsLeft(channel.end,t)+'s'
  else if(p.recall>t)activity=(p.nimbus?'Flying ':'Recall ')+tenthsLeft(p.recall,t)+'s'
  else if(hurt)activity='Hit −'+Math.ceil(hit.amount)
  else if(input.move.x||input.move.y)activity='Steering'
  else if(input.order?.goal)activity=input.order.attackMove?'Attack-move':'On route'
  else activity=low?'Low HP':'Level '+p.level
  return {kind,health,activity,ratio}
}

// The planned path and living walk share their goal, but never the order.
// Changing legs within the same route keeps Stop attached to that route.
export function shopRoute(g){
  if(g.winner!==null||g.replay||g.practice||g.botPlayer)return
  const order=routeOrder(g),life=g.player.life
  if(!order?.goal)return awaitingSpawn(g)?{life,label:'Plan a route for respawn'}:undefined
  const {first,total}=routeTimes(g,null,true)
  const count=1+order.queue.length
  const kind=order.attackMove?'attack-move':'route'
  let label='Stop '+kind,eta='',next=''
  if(Number.isFinite(total)){
    eta='~'+Math.ceil(total)+'s'
    if(count>1)next='~'+Math.ceil(first)+'s'
    label+=next?' · Next '+next+' · '+count+' stops · '+eta+' total':' · Arrive in '+eta
  }
  return {life,order,label,eta,next}
}

export function sameShopRoute(g,shown){
  if(!shown||g.winner!==null||g.player.life!==shown.life)return false
  const current=routeOrder(g)
  return shown.order?current===shown.order:awaitingSpawn(g)&&!current
}

export function bindShopStatus(game,after,controls){
  const node=document.createElement('span')
  node.className='shopState'
  node.setAttribute('role','group')
  node.innerHTML='<span></span><i aria-hidden="true"></i><span><b></b></span>'
  after.after(node)
  const leg=node.lastChild.firstChild
  const detail=document.createTextNode('')
  leg.after(detail)
  let extra,prior,previousWidth,button,shown
  function activate(e,pressed){
    const active=()=>button.closest('dialog[open]')&&!button.hidden&&
      !document.querySelector('.shopPresets[open],.gearReplace[open]')&&sameShopRoute(game,pressed)
    if(!active()||!controls.beforeCommand(e)||!active())return
    if(pressed.order){
      game.stopAttacks()
      refresh()
    }else controls.plan()
  }
  if(controls){
    button=document.createElement('button')
    button.className='shopRoute'
    node.append(button)
    controls.bindCommand(button,activate,()=>shown)
    let space
    button.onkeydown=e=>{
      if(e.key!==' ')return
      e.preventDefault()
      if(!e.repeat)space=shown
    }
    button.onblur=()=>space=null
    button.onkeyup=e=>{
      if(e.key!==' ')return
      e.preventDefault()
      activate(e,space)
      space=null
    }
  }
  function refresh(){
    const {kind,health,activity,ratio}=shopState(game)
    const text=health+' · '+activity
    if(button){
      shown=shopRoute(game)
      const hidden=!shown
      if(button.hidden!==hidden)button.hidden=hidden
      if(shown&&button.title!==shown.label){
        button.title=shown.label
        button.setAttribute('aria-label',shown.label)
        const action=shown.order?'Stop':'Route'
        if(button.textContent!==action)button.textContent=action
        button.classList.toggle('stop',!!shown.order)
        if(shown.order)button.setAttribute('aria-keyshortcuts','X')
        else button.removeAttribute('aria-keyshortcuts')
      }
    }
    const next=kind!=='hit'&&shown?.next?shown.next+' → ':''
    const message=kind==='hit'?activity:shown?.eta||activity
    if(leg.textContent!==next)leg.textContent=next
    if(detail.data!==message)detail.data=message
    if(extra&&!extra.isConnected)extra=null
    if(extra&&(extra.textContent!==text||extra.dataset.life!==kind)){
      extra.textContent=text
      extra.dataset.life=kind
    }
    const width=Math.round(ratio*1000)/10
    if(prior===text&&kind===node.dataset.life&&width===previousWidth)return
    prior=text
    previousWidth=width
    node.dataset.life=kind
    node.setAttribute('aria-label',text)
    node.firstChild.textContent=health
    node.style.setProperty('--remaining',width+'%')
  }
  refresh()
  return {refresh,watch(el){extra=el;refresh()},stop(e){if(shown?.order)activate(e,shown)}}
}
