import {soundEnabled,unlock} from './audio.js'
import {items} from './game.js'
import {art} from './heroes.js'

const key='hok.preferences'
export const settings={quality:'standard',target:'default',sound:true,numbers:true,auto:true,order:-1}
try{
  const saved=JSON.parse(localStorage.getItem(key))
  for(const k of Object.keys(settings)){
    if(typeof saved?.[k]===typeof settings[k])settings[k]=saved[k]
  }
}catch{}
soundEnabled(settings.sound)
function save(){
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
      <button id="guide"><img src="assets/lobby-battle.png" alt="">How to play</button>
    </nav>`
  const $=s=>root.querySelector(s)
  $('#play').onclick=()=>draft()
  $('#heroes').onclick=$('.profile').onclick=()=>draft(true)
  $('#guide').onclick=$('.help').onclick=help
  $('#settings').onclick=()=>{
    dialog.innerHTML=`<form method="dialog" class="settings">
      <h2>Settings</h2>
      <label>Graphics<select name="quality">
        <option value="eco">Low</option><option value="standard">Standard</option><option value="high">High</option>
      </select></label>
      <label>Target priority<select name="target">
        <option value="default">Prefer heroes</option><option value="near">Nearest</option><option value="weak">Lowest HP %</option>
      </select></label>
      <label>Sound effects<input type="checkbox" name="sound"></label>
      <label>Damage numbers<input type="checkbox" name="numbers"></label>
      <label>Auto-upgrade skills<input type="checkbox" name="auto"></label>
      <button class="gold">Save</button> <button type="button">Cancel</button>
    </form>`
    const form=dialog.querySelector('form')
    const fields=form.querySelectorAll('input,select')
    for(const el of fields)el[el.type==='checkbox'?'checked':'value']=settings[el.name]
    form.onsubmit=()=>{
      for(const el of fields)settings[el.name]=el.type==='checkbox'?el.checked:el.value
      soundEnabled(settings.sound);unlock();save()
    }
    form.querySelector('[type=button]').onclick=()=>dialog.close()
    dialog.showModal()
  }
  $('#equipment').onclick=()=>{
    dialog.innerHTML=`<h2>Equipment</h2><p>Choose an item to highlight in the battle shop. Tap it again to clear your choice.</p>
      <section class="goods">${items.map(([name,cost,note],i)=>`<button data-order="${i}">${name} · ${cost}<br><small>${note}</small></button>`).join('')}</section>
      <button class="gold">Done</button>`
    const choices=dialog.querySelectorAll('[data-order]')
    const update=()=>choices.forEach((b,i)=>b.setAttribute('aria-pressed',i===settings.order))
    choices.forEach((b,i)=>b.onclick=()=>{
      settings.order=settings.order===i?-1:i
      save();update()
    })
    update()
    dialog.querySelector('.gold').onclick=()=>dialog.close()
    dialog.showModal()
  }
}
