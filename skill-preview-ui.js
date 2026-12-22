import {onPanelClose} from './dialog.js'
import {editOrder} from './skill-order-ui.js'
import {activeLoadout} from './loadouts.js'
import {art} from './heroes.js'
import {heroSkills} from './hero-skills.js'
import {showCombos} from './combo-ui.js'
import {previewRanks,previewPassive} from './skill-preview.js'
import {spearTable} from './spear-guide.js'
import {castInstructions,castOverride,chargedSkill,matchKeys,setCastOverride} from './match-keys.js'

function castOptions(panel,h,slot,settings,save){
  const key=matchKeys(settings).skills[slot]
  const charged=chargedSkill(h.id,slot)
  const choices={inherit:'Use global',press:'Key press',release:'Release',click:'Left click'}
  panel.innerHTML=`<div role="group" aria-label="Cast timing for ${h.skills[slot][0]}">
    <b>In match <kbd>${key}</kbd></b>
    ${charged?'':Object.entries(choices).map(([mode,label])=>`<button data-cast="${mode}">${label}</button>`).join('')}
    </div><output></output>`
  const buttons=panel.querySelectorAll('button')
  function update(){
    const current=castOverride(settings,h.id,slot)
    for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.cast===current)
    panel.querySelector('output').textContent=castInstructions(settings,h.id,slot,key)
  }
  for(const button of buttons)button.onclick=()=>{
    setCastOverride(settings,h.id,slot,button.dataset.cast)
    save()
    update()
  }
  update()
}

export function showSkillPreview(dialog,h,selected,settings,save,begin){
  const skills=heroSkills(h)
  const keys=h.id===153?'qertp':'qerp'
  const desktop=matchMedia('(pointer:fine)').matches
  const labels=desktop?keys.toUpperCase():['I','II','III',...(h.id===153?['IV']:[]),'P']
  dialog.innerHTML=`<section class="skillPreview">
    <header><img src="${art(h)}" alt=""><strong>${h.name}</strong>
      <label><input type="checkbox" checked> Arcana</label><button aria-label="Close skills">×</button></header>
    <nav aria-label="Skills">${skills.map(({title,icon},i)=>`<button aria-label="${title}" title="${title}" aria-keyshortcuts="${keys[i].toUpperCase()}">${icon||labels[i]}</button>`).join('')}</nav>
    <div class="planLine"><span>Loadout ${activeLoadout(h,settings)+1}</span><button aria-haspopup="dialog">Edit skill order ›</button><button class="seeCombos" aria-haspopup="dialog">Combos ›</button></div>
    <div class="rankScroll" tabindex="0" aria-live="polite"></div>
  </section>`
  const section=dialog.firstElementChild,scroll=section.querySelector('.rankScroll')
  const buttons=[...section.querySelectorAll('nav button')],arcana=section.querySelector('input')
  function draw(){
    const {title,text}=skills[selected]
    const passive=selected===skills.length-1
    const cost=passive?'Passive':selected<3&&h.mana?h.cost[selected]+' MP':'No mana cost'
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
    const levels=passive&&previewPassive(h,settings,arcana.checked)
    const table=passive&&h.id===538?spearTable(levels):passive?`<table class="passiveLevels">
      <thead><tr><th>Hero Lv.</th><th>Effect</th></tr></thead>
      <tbody>${levels.map(r=>`<tr><th scope="row">${r.level}</th><td>${r.detail}</td></tr>`).join('')}</tbody>
      </table>`:`<table>
      <thead><tr><th>Rank</th><th>Hero Lv.</th><th>Cooldown</th><th>Effect</th></tr></thead>
      <tbody>${previewRanks(h,settings,arcana.checked)[selected].map(r=>`<tr><th scope="row">${r.rank}</th><td>${r.level}</td><td>${+r.cooldown.toFixed(2)}s</td><td>${r.details.join(' · ')}</td></tr>`).join('')}</tbody>
      </table>`
    const casting=desktop&&selected<3
    scroll.innerHTML=`<h2>${title}<small>${cost}</small></h2><p>${text}</p>${casting?'<div class="castOptions"></div>':''}${table}
      <small>${passive?'':'Your skill order · '}${arcana.checked?'With Arcana':'Base stats'} · Before equipment and enemy defenses</small>`
    if(casting)castOptions(scroll.querySelector('.castOptions'),h,selected,settings,save)
    scroll.scrollTop=0
  }
  buttons.forEach((b,i)=>b.onclick=()=>{selected=i;draw()})
  arcana.onchange=draw
  section.querySelector('.seeCombos').onclick=()=>showCombos(h,settings,desktop,{begin})
  section.querySelector('.planLine button').onclick=()=>{
    const page={orders:{...settings.orders}},child=document.createElement('dialog')
    document.body.append(child)
    child.onclose=()=>{
      child.remove()
      if(page.orders[h.id]===settings.orders[h.id])return
      settings.orders[h.id]=page.orders[h.id]
      save()
      draw()
    }
    editOrder(child,h,page)
  }
  section.querySelector('header button').onclick=()=>dialog.close()
  function shortcut(e){
    if(!section.isConnected||e.altKey||e.ctrlKey||e.metaKey)return
    let i=keys.indexOf(e.key.toLowerCase())
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')i=(selected+(e.key==='ArrowRight'?1:-1)+keys.length)%keys.length
    if(i<0)return
    e.preventDefault()
    buttons[i].click()
    buttons[i].focus()
  }
  // WebKit gives the dialog itself focus after a mouse click on a tab or label.
  dialog.addEventListener('keydown',shortcut)
  onPanelClose(dialog,section,()=>dialog.removeEventListener('keydown',shortcut))
  draw()
  dialog.showModal()
  buttons[selected].focus()
}
