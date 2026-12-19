import {editOrder} from './skill-order-ui.js'
import {activeLoadout} from './loadouts.js'
import {art,skillIcon} from './heroes.js'
import {passives,passiveIcon} from './passives.js'
import {shadowInfo} from './gao.js'
import {previewRanks} from './skill-preview.js'

export function showSkillPreview(dialog,h,selected,settings,save){
  const skills=h.skills.map(([title,,text],i)=>({title,text,icon:skillIcon(h,i)}))
  if(h.id===153)skills.push({title:'Shadow',text:shadowInfo,icon:skillIcon(h,3)})
  const [title,text]=passives[h.id]
  skills.push({title,text,icon:passiveIcon(h)})
  const keys=h.id===153?'qertp':'qerp'
  const labels=matchMedia('(pointer:fine)').matches?keys.toUpperCase():['I','II','III',...(h.id===153?['IV']:[]),'P']
  dialog.innerHTML=`<section class="skillPreview">
    <header><img src="${art(h)}" alt=""><strong>${h.name}</strong>
      <label><input type="checkbox" checked> Arcana</label><button aria-label="Close skills">×</button></header>
    <nav aria-label="Skills">${skills.map(({title,icon},i)=>`<button aria-label="${title}" title="${title}" aria-keyshortcuts="${keys[i].toUpperCase()}">${icon||labels[i]}</button>`).join('')}</nav>
    <div class="planLine"><span>Loadout ${activeLoadout(h,settings)+1}</span><button aria-haspopup="dialog">Edit skill order ›</button></div>
    <div class="rankScroll" tabindex="0" aria-live="polite"></div>
  </section>`
  const section=dialog.firstElementChild,scroll=section.querySelector('.rankScroll')
  const buttons=[...section.querySelectorAll('nav button')],arcana=section.querySelector('input')
  function draw(){
    const {title,text}=skills[selected]
    const rows=previewRanks(h,settings,arcana.checked)[selected]
    const cost=selected<3&&h.mana?h.cost[selected]+' MP':rows?'No mana cost':'Passive'
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
    arcana.disabled=!rows
    scroll.innerHTML=`<h2>${title}<small>${cost}</small></h2><p>${text}</p>`
    if(rows)scroll.innerHTML+=`<table>
      <thead><tr><th>Rank</th><th>Hero Lv.</th><th>Cooldown</th><th>Effect</th></tr></thead>
      <tbody>${rows.map(r=>`<tr><th scope="row">${r.rank}</th><td>${r.level}</td><td>${+r.cooldown.toFixed(2)}s</td><td>${r.details.join(' · ')}</td></tr>`).join('')}</tbody>
      </table><small>Your skill order · ${arcana.checked?'With Arcana':'Base stats'} · Before equipment and enemy defenses</small>`
    scroll.scrollTop=0
  }
  buttons.forEach((b,i)=>b.onclick=()=>{selected=i;draw()})
  arcana.onchange=draw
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
  section.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    let i=keys.indexOf(e.key.toLowerCase())
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')i=(selected+(e.key==='ArrowRight'?1:-1)+keys.length)%keys.length
    if(i<0)return
    e.preventDefault()
    buttons[i].click()
    buttons[i].focus()
  }
  draw()
  dialog.showModal()
  buttons[selected].focus()
}
