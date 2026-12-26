import {lowHealth} from './allies.js'
import {tenthsLeft} from './match-clock.js'
import {respawnClock,respawnProgress} from './respawn.js'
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

export function bindShopStatus(game,after){
  const node=document.createElement('span')
  node.className='shopState'
  node.setAttribute('role','group')
  node.innerHTML='<span></span><i aria-hidden="true"></i><span></span>'
  after.after(node)
  let extra,prior,previousWidth
  function refresh(){
    const {kind,health,activity,ratio}=shopState(game)
    const text=health+' · '+activity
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
    node.lastChild.textContent=activity
    node.style.setProperty('--remaining',width+'%')
  }
  refresh()
  return {refresh,watch(el){extra=el;refresh()}}
}
