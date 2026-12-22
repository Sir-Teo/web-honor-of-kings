import {settings,save} from './settings.js'
import {art} from './heroes.js'
import {items,indexOf} from './equipment.js'
import {commonSkills} from './common.js'
import {activeLoadout,loadoutPages,copiedBuild,storeBuild,spellFor} from './loadouts.js'

function gear(ids,count=0){
  return `<div class="copyGear">${ids.map((id,i)=>{
    const item=items[indexOf(id)]
    return `<span class="${i<count?'copied':''}"><img src="${item.icon}" alt="">${item.name}</span>`
  }).join('')}</div>`
}

export function copyGear(hero,bag,done){
  const dialog=document.createElement('dialog')
  const pages=loadoutPages(hero,settings),active=activeLoadout(hero,settings)
  let slot=pages.findIndex((_,i)=>i!==active)
  dialog.setAttribute('aria-label','Copy build')
  dialog.innerHTML=`<section class="loadouts copyBuild">
    <header><img src="${art(hero)}" alt=""><div><h2>${hero.name} · Copy build</h2>
      <small>Arcana and skill order stay the same.</small></div></header>
    <nav>${pages.map((_,i)=>`<button>Loadout ${i+1}${i===active?'<small>In use</small>':''}</button>`).join('')}</nav>
    <div class="copyPreview" aria-live="polite"></div>
    <footer><button>Cancel</button><button class="gold"></button></footer>
  </section>`
  const tabs=[...dialog.querySelectorAll('nav button')]
  const preview=dialog.querySelector('.copyPreview')
  const [cancel,confirm]=dialog.querySelectorAll('footer button')
  function select(i){
    slot=i
    tabs.forEach((button,j)=>button.setAttribute('aria-pressed',i===j))
    const page=pages[i],plan=copiedBuild(hero,bag,page)
    confirm.textContent='Save to loadout '+(i+1)
    confirm.disabled=!plan
    const spell=spellFor(hero,page)
    preview.innerHTML=plan?`
      <b>Preview · ${bag.length} copied${bag.length<6?' · '+(6-bag.length)+' kept':''}</b>
      ${gear(plan.ids,bag.length)}
      <p>${plan.spell===spell?'Common skill · '+commonSkills[spell].name:'Smite replaces '+commonSkills[spell].name+' for jungle equipment.'}</p>
      <b>Current loadout ${i+1}</b>${gear(plan.old)}
      <small>${i===active?'Updates the active build.':'Loadout '+(active+1)+' stays active.'} Your current match skill stays the same.</small>`
      :'<p>This inventory cannot form a compatible six-item build.</p>'
    preview.scrollTop=0
  }
  tabs.forEach((button,i)=>button.onclick=()=>select(i))
  cancel.onclick=()=>dialog.close()
  confirm.onclick=()=>{
    if(!storeBuild(hero,settings,slot,bag))return
    done(save()?'Saved to '+(slot+1):'Session only')
    dialog.close()
  }
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.altKey||e.metaKey||e.ctrlKey)return
    const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
    if(!step&&!/^[123]$/.test(e.key))return
    e.preventDefault()
    select(step?(slot+step+tabs.length)%tabs.length:Number(e.key)-1)
    tabs[slot].focus()
  }
  dialog.onclose=()=>dialog.remove()
  select(slot)
  document.body.append(dialog)
  dialog.showModal()
  tabs[slot].focus()
}
