import {showHistory} from './history-ui.js'
import {soundEnabled,unlock} from './audio.js'
import {equipment} from './shop.js'
import {art} from './heroes.js'

const key='hok.preferences'
export const settings={quality:'standard',shadows:true,target:'default',advanced:true,portraits:true,sound:true,numbers:true,auto:true,order:-1,builds:{},spells:{},arcana:{}}
try{
  const saved=JSON.parse(localStorage.getItem(key))
  for(const k of Object.keys(settings)){
    if(typeof saved?.[k]===typeof settings[k])settings[k]=saved[k]
  }
}catch{}
for(const field of ['builds','spells','arcana'])if(!settings[field]||Array.isArray(settings[field]))settings[field]={}
soundEnabled(settings.sound)
export function save(){
  try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
}

export function lobby(root,dialog,pick,draft,help){
  root.className='lobby'
  root.innerHTML=`
    <header>
      <button class="profile"><img src="${art(pick)}" alt="">${pick.name}</button>
      <button id="settings">Settings</button>
      <button class="help" aria-label="Controls">?</button>
    </header>
    <img class="brand" alt="Honor of Kings" src="assets/logo.png">
    <section class="launch">
      <h1>Hero’s Gorge</h1>
      <small>5v5 · Battle against AI</small>
      <button id="play">Start Battle</button>
    </section>
    <nav>
      <button id="heroes"><img src="assets/lobby-heroes.png" alt="">Heroes</button>
      <button id="equipment"><img src="assets/lobby-equipment.png" alt="">Equipment</button>
      <button id="history"><img src="assets/record.png" alt="">History</button>
      <button id="guide"><img src="assets/lobby-battle.png" alt="">How to play</button>
    </nav>`
  const $=s=>root.querySelector(s)
  $('#play').onclick=()=>draft()
  $('#heroes').onclick=$('.profile').onclick=()=>draft(true)
  $('#history').onclick=()=>showHistory(dialog)
  $('#guide').onclick=$('.help').onclick=help
  $('#settings').onclick=()=>{
    dialog.innerHTML=`<form method="dialog" class="settings">
      <h2>Settings</h2>
      <label>Graphics<select name="quality">
        <option value="eco">Low</option><option value="standard">Standard</option><option value="high">High</option>
      </select></label>
      <label>Dynamic shadows<input type="checkbox" name="shadows"></label>
      <label>Target priority<select name="target">
        <option value="default">Prefer heroes</option><option value="near">Nearest</option><option value="weak">Lowest HP %</option><option value="absolute">Lowest HP</option>
      </select></label>
      <label>Enemy portraits<input type="checkbox" name="portraits"></label>
      <label>Minion and tower buttons<input type="checkbox" name="advanced"></label>
      <label>Sound effects<input type="checkbox" name="sound"></label>
      <label>Damage numbers<input type="checkbox" name="numbers"></label>
      <label>Auto-upgrade skills<input type="checkbox" name="auto"></label>
      <button class="gold">Save</button> <button type="button">Cancel</button>
    </form>`
    const form=dialog.querySelector('form')
    const fields=form.querySelectorAll('input,select')
    for(const el of fields)el[el.type==='checkbox'?'checked':'value']=settings[el.name]
    const {quality,shadows}=form.elements
    let preferred=shadows.checked
    shadows.onchange=()=>{preferred=shadows.checked}
    quality.onchange=()=>{
      shadows.disabled=quality.value==='eco'
      shadows.checked=!shadows.disabled&&preferred
    }
    quality.onchange()
    form.onsubmit=()=>{
      for(const el of fields)settings[el.name]=el.type==='checkbox'?el.checked:el.value
      settings.shadows=preferred
      soundEnabled(settings.sound);unlock();save()
    }
    form.querySelector('[type=button]').onclick=()=>dialog.close()
    dialog.showModal()
  }
  $('#equipment').onclick=()=>equipment(dialog,settings,{hero:pick,onSave:save,onClose:()=>dialog.close()})
}
