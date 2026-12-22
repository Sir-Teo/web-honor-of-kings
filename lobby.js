import {settings,save} from './settings.js'
import {laneSummary,pickLanes} from './prepick-ui.js'
import {prepareDraft} from './prepick.js'
import {confirmMatch} from './match-confirm.js'
import {levels} from './difficulty.js'
import {art} from './heroes.js'
import {lobbyEffects} from './lobby-effects.js'

// A slow first visit should not start a second draft on a repeat tap.
// Keep the current lobby until the destination is available. Show feedback
// only if the import takes long enough to see it.
async function openScreen({root,dialog},load,show,panels=[]){
  if(root.inert||dialog.open)return
  const origin=document.activeElement
  root.inert=true
  // Keep the shared dialog free for the destination. A queued close
  // event from the loading prompt must not tear down the new screen.
  let prompt
  const timer=setTimeout(()=>{
    prompt=document.createElement('dialog')
    prompt.innerHTML='<p role="status">Loading…</p><button autofocus>Cancel</button>'
    prompt.querySelector('button').onclick=cancel
    prompt.oncancel=cancel
    document.body.append(prompt)
    prompt.showModal()
  },160)
  // Keep at most one request to open a panel on the destination.
  // Never carry confirmations or edits across a screen transition.
  let panel
  function loadingKey(e){
    if(e.key==='Escape'){
      e.preventDefault()
      cancel()
      return
    }
    if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
    const key=e.key.toUpperCase()
    if(panels.includes(key)){
      e.preventDefault()
      panel=key
    }
  }
  function clear(){
    window.removeEventListener('keydown',loadingKey)
    clearTimeout(timer)
    prompt?.remove()
    root.inert=false
    origin?.focus({preventScroll:true})
  }
  let cancelled=false
  function cancel(){
    cancelled=true
    clear()
  }
  window.addEventListener('keydown',loadingKey)
  let screen
  try{
    screen=await load()
  }catch(error){
    if(cancelled)return
    clear()
    console.error(error)
    dialog.innerHTML='<p role="alert">Could not load this screen. Check the connection and reload the game.</p><button class="gold">Reload</button> <button autofocus>Back</button>'
    dialog.querySelector('.gold').onclick=()=>location.reload()
    dialog.lastElementChild.onclick=()=>dialog.close()
    dialog.showModal()
    return
  }
  if(cancelled)return
  clear()
  show(screen,panel)
}

export function lobby(ui,pick){
  const {root,dialog,help}=ui
  root.className='lobby'
  root.innerHTML=`
    <header>
      <button class="profile"><span><img src="${art(pick)}" alt="">${pick.name}</span></button>
      <button id="settings" aria-label="Settings" title="Settings"><img src="assets/pause-settings.png" alt=""></button>
      <button class="help" aria-label="Controls">?</button>
    </header>
    <img class="brand" alt="Honor of Kings" src="assets/logo.png">
    <section class="launch">
      <div class="launchHeading"><h1>Hero’s Gorge</h1><button id="banPick" aria-keyshortcuts="D" title="Ban and pick · 5v5 AI (D)"><img alt="" src="assets/bp-vs.png">Draft</button></div>
      <button id="prepick" aria-keyshortcuts="L" aria-haspopup="dialog" title="Lane Pre-pick (L)"><span></span> ▾</button>
      <div id="difficulty" role="group" aria-label="Enemy AI difficulty">
        ${levels.map(level=>`<button value="${level}" aria-pressed="${level===settings.difficulty}">${level}</button>`).join('')}
      </div>
      <div class="modes">
        <button id="solo" aria-keyshortcuts="X" title="Practice (X)"><span>Practice</span></button>
        <button id="play" aria-keyshortcuts="Enter" aria-label="Start Battle" title="Start Battle (Enter)">
          <small>5v5 AI</small><i class="launchLine"></i><img src="assets/lobby-title.png" alt="Start">
          <i class="launchLight"><i class="launchSweep" hidden><i></i></i></i>
        </button>
      </div>
    </section>
    <nav>
      <button id="heroes"><span><img src="assets/lobby-heroes.png" alt="">Heroes</span></button>
      <button id="equipment"><span><img src="assets/lobby-equipment.png" alt="">Equipment</span></button>
      <button id="history"><span><img src="assets/record.png" alt="">History</span></button>
      <button id="guide"><span><img src="assets/lobby-battle.png" alt="">How to play</span></button>
    </nav>`
  const $=s=>root.querySelector(s)
  const effects=lobbyEffects(root,settings)
  function draft(library,setup){
    openScreen(ui,()=>import('./client.js'),(client,panel)=>{
      effects.dispose()
      client.draft(ui,pick,library,setup,panel==='/')
      if(panel&&panel!=='/')root.querySelector(`[aria-keyshortcuts="${panel}"]`)?.click()
    },setup?.competitive?['P','S']:['B','A','G','S','I','/'])
  }
  const choices=root.querySelectorAll('#difficulty button')
  for(const choice of choices)choice.onclick=()=>{
    settings.difficulty=choice.value
    for(const button of choices)button.setAttribute('aria-pressed',button===choice)
    save()
  }
  const preference=$('#prepick')
  function refreshLanes(){
    preference.querySelector('span').innerHTML=laneSummary(settings.prepick)
    const choice=preference.querySelector('span').textContent
    preference.setAttribute('aria-label',choice==='Lane Pre-pick'?choice:'Lane Pre-pick · '+choice)
  }
  refreshLanes()
  preference.onclick=()=>pickLanes(dialog,pick,settings,plan=>{
    settings.prepick=plan
    save()
    refreshLanes()
  })
  function start(button,competitive){
    const enterMatch=()=>{
      const setup=prepareDraft(pick,settings)
      draft(false,competitive?{pick,...setup,competitive}:setup)
    }
    if(settings.matchConfirm)confirmMatch(dialog,button,pick,settings.difficulty,competitive,enterMatch)
    else enterMatch()
  }
  $('#play').onclick=()=>start($('#play'),false)
  $('#banPick').onclick=()=>start($('#banPick'),true)
  $('#solo').onclick=()=>draft(true,{pick,practice:true})
  $('#heroes').onclick=$('.profile').onclick=()=>draft(true)
  $('#history').onclick=()=>openScreen(ui,()=>import('./history-ui.js'),
    ({showHistory})=>showHistory(dialog,setup=>draft(false,setup),settings))
  $('#guide').onclick=$('.help').onclick=help
  $('#settings').onclick=()=>openScreen(ui,()=>import('./lobby-settings.js'),
    ({lobbySettings})=>lobbySettings(dialog,pick,effects))
  $('#equipment').onclick=()=>openScreen(ui,()=>import('./shop.js'),
    ({equipment})=>equipment(dialog,settings,{hero:pick,onSave:save,onClose:()=>dialog.close()}))
}
