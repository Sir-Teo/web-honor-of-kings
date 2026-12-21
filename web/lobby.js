import {attackControls} from './assets/attack-controls.js'
import {wheelControls} from './assets/wheel-controls.js'
import {laneSummary,pickLanes} from './prepick-ui.js'
import {prepareDraft} from './prepick.js'
import {confirmMatch} from './match-confirm.js'
import {layoutSettings} from './layout-editor.js'
import {keyEditor} from './key-editor.js'
import {difficulty,levels} from './difficulty.js'
import {wheelSettings} from './wheel-settings.js'
import {matchFields,fillPreferences,readPreference} from './preferences.js'
import {copyBuild} from './copy-build.js'
import {showHistory} from './history-ui.js'
import {configureAudio,unlock} from './audio.js'
import {equipment} from './shop.js'
import {art} from './heroes.js'
import {lobbyEffects} from './lobby-effects.js'

const key='hok.preferences'
export const settings={difficulty:'Standard',matchConfirm:false,autoReject:false,prepick:{},favorites:[],wanted:[],banPresets:[],autoBan:false,quality:'standard',cameraElevation:'standard',heroNames:'off',mvpPlayback:'full',keepAwake:false,battleGuide:false,shadows:true,target:'default',chase:attackControls.distances[attackControls.position],chaseWhenMove:attackControls.chaseWhenMove,stickMode:'fixed',shopTabsRight:false,shopLayout:'classic',keyboard:'qwerty',keyLayouts:{},touchLayouts:{},panSpeed:'normal',skillWheel:'normal',wheelOrigin:'fixed',cancelDelay:0,dashAim:'target',flashAim:'face',collisionWarning:false,skillRadius:110,aimByHero:{},castByHero:{},quickCast:false,clickCast:false,edgeCancel:false,touchCast:'release',holdSkillInfo:true,followSkills:false,aimInset:true,autoBuy:false,autoAttack:false,preciseAttack:false,advanced:true,lastHitHints:true,portraits:true,edgeAlerts:true,healthWarning:true,visionRange:false,sound:true,interfaceVolume:100,effectsVolume:100,announcerVolume:100,voiceVolume:100,voices:true,numbers:true,auto:true,order:-1,orders:{},builds:{},spells:{},arcana:{},loadouts:{}}
try{
  const saved=JSON.parse(localStorage.getItem(key))
  // Earlier browser builds always aimed relative to the initial press.
  if(saved&&!saved.wheelOrigin)settings.wheelOrigin='finger'
  for(const k of Object.keys(settings)){
    if(typeof saved?.[k]===typeof settings[k])settings[k]=saved[k]
  }
}catch{}
settings.difficulty=difficulty(settings.difficulty)
if(!attackControls.distances.includes(settings.chase))settings.chase='off'
if(!wheelControls.touchCast.includes(settings.touchCast))settings.touchCast='release'
if(!wheelControls.flashDirections.includes(settings.flashAim))settings.flashAim='face'
if(settings.keyboard!=='azerty')settings.keyboard='qwerty'
if(settings.quickCast)settings.clickCast=false
for(const field of ['touchLayouts','keyLayouts','builds','spells','arcana','loadouts','orders','aimByHero','castByHero'])if(!settings[field]||Array.isArray(settings[field]))settings[field]={}
settings.favorites=Array.isArray(settings.favorites)?[...new Set(settings.favorites.filter(Number.isInteger))]:[]
configureAudio(settings)
export function save(){
  try{localStorage.setItem(key,JSON.stringify(settings));return true}catch{return false}
}

export function copyGear(hero,bag,done){
  copyBuild(hero,bag,settings,save,done)
}

export function lobby(root,dialog,pick,enter,help){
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
  function draft(...args){
    effects.dispose()
    enter(...args)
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
  $('#history').onclick=()=>showHistory(dialog,setup=>draft(false,setup),copyGear,settings)
  $('#guide').onclick=$('.help').onclick=help
  $('#settings').onclick=()=>{
    dialog.innerHTML=`<form method="dialog" class="settings">
      <h2>Settings</h2>
      ${matchFields(`
      <label>Graphics<select name="quality">
        <option value="eco">Low</option><option value="standard">Standard</option><option value="high">High</option>
      </select></label>
      <label>Dynamic shadows<input type="checkbox" name="shadows"></label>
      <label>5v5 match confirmation<input type="checkbox" name="matchConfirm"></label>
      <small class="chaseHelp">Confirm within 30 seconds before Hero Selection or Draft.</small>
      `)}
      <button class="gold">Save</button> <button type="button">Cancel</button>
    </form>`
    const form=dialog.querySelector('form')
    const fields=fillPreferences(form,settings)
    const saveLayout=layoutSettings(form,settings,pick)
    const saveKeys=keyEditor(form,settings)
    const saveWheel=wheelSettings(form,settings,pick)
    const {quality,shadows}=form.elements
    let preferred=shadows.checked
    shadows.onchange=()=>{preferred=shadows.checked}
    quality.onchange=()=>{
      shadows.disabled=quality.value==='eco'
      shadows.checked=!shadows.disabled&&preferred
    }
    quality.onchange()
    form.onsubmit=()=>{
      for(const el of fields)readPreference(el,settings)
      saveWheel()
      saveLayout()
      saveKeys()
      settings.shadows=preferred
      effects.sync()
      configureAudio(settings);unlock();save()
    }
    form.querySelector(':scope > [type=button]').onclick=()=>dialog.close()
    dialog.showModal()
  }
  $('#equipment').onclick=()=>equipment(dialog,settings,{hero:pick,onSave:save,onClose:()=>dialog.close()})
}
