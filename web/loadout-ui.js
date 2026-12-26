import {editOrder} from './skill-order-ui.js'
import {activeLoadout,applyLoadout,loadoutPages,spellFor} from './loadouts.js'
import {commonSkills,recommended} from './common.js'
import {buildFor,indexOf,items} from './equipment.js'
import {pageFor,bonuses,summary,arcana} from './arcana.js'
import {editArcana} from './arcana-ui.js'
import {equipment} from './shop.js'
import {art} from './heroes.js'
import {popularLoadouts} from './popular-loadouts.js'
import {chooseSpell} from './spellbook.js'

// Only player loadouts follow lane changes. The opponent and bot pickers
// still select a concrete spell for the current match.
export function chooseLoadoutSpell(dialog,hero,page,changed){
  const id=hero.id,current=spellFor(hero,page)
  chooseSpell(dialog,current,key=>{
    if(key)page.spells[id]=key
    else delete page.spells[id]
    changed?.()
  },{key:recommended(hero),auto:page.spells[id]!==current})
}

function plan(hero,page){
  return buildFor(hero,page.builds,spellFor(hero,page)).map(id=>items[indexOf(id)])
}
const gearStrip=gear=>`<span class="kitItems">${gear.map(item=>`<span><img alt="" src="${item.icon}">${item.name}</span>`).join('')}</span>`
const price=gear=>gear.reduce((n,item)=>n+item.price,0)

export function browsePopular(dialog,hero,apply,slot){
  const options=popularLoadouts(hero)
  const bot=slot==null
  dialog.className='popular'
  dialog.setAttribute('aria-label','Popular loadouts')
  dialog.innerHTML=`<header><img src="${art(hero)}" alt=""><div><h2>${hero.name} · Popular</h2>
    <small>${bot?'Team setup · Bot loadout':'Preview in Loadout '+(slot+1)+' before saving'}</small></div><button aria-label="Cancel">×</button></header>
    <section>${options.map(({name,builds,spells,arcana:runes},i)=>{
      const gear=builds[hero.id].map(id=>items[indexOf(id)]),key=spells[hero.id]
      const mix=runes[hero.id].flatMap((n,j)=>n?[`<span data-color="${Math.floor(j/10)}">${arcana[j][0]} ×${n}</span>`]:[])
      return `<article>
        <h3>${name}</h3><small>${price(gear)} gold</small>
        ${gearStrip(gear)}
        <div class="popularRunes">${mix.join('')}</div>
        <strong><img alt="" src="assets/skills/common-${key}.png">${commonSkills[key].name}</strong>
        <button class="gold" aria-keyshortcuts="${i+1}">${bot?'Use for bot':'Use in slot '+(slot+1)}</button>
      </article>`
    }).join('')}</section>`
  const buttons=[...dialog.querySelectorAll('article button')]
  buttons.forEach((b,i)=>b.onclick=()=>{
    const {builds,spells,arcana}=options[i]
    apply({builds,spells,arcana})
    dialog.close()
  })
  dialog.querySelector('header button').onclick=()=>dialog.close()
  dialog.onkeydown=e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return
    if(/^[12]$/.test(e.key)){
      e.preventDefault()
      buttons[Number(e.key)-1].click()
    }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault()
      buttons[e.key==='ArrowUp'?0:1].focus()
    }
  }
  dialog.showModal()
  buttons[0].focus({preventScroll:true})
}

export function loadoutLabel(hero,settings){
  const icons=plan(hero,settings).map(item=>`<img src="${item.icon}" alt="">`).join('')
  return `<span>Loadout ${activeLoadout(hero,settings)+1} ▾</span><span>${icons}</span>`
}

export function editLoadouts(dialog,hero,settings,save){
  const pages=loadoutPages(hero,settings),active=activeLoadout(hero,settings)
  let selected=active
  dialog.innerHTML=`<section class="loadouts">
    <header><img src="${art(hero)}" alt=""><div><h2>${hero.name}</h2><small>${hero.lane} · Loadouts</small></div>
      <button data-edit="popular" aria-haspopup="dialog" aria-keyshortcuts="P">Popular</button>
      <button aria-label="Cancel">×</button></header>
    <nav>${pages.map((_,i)=>`<button aria-keyshortcuts="${i+1}">Loadout ${i+1}${i===active?'<small>In use</small>':''}</button>`).join('')}</nav>
    <section class="setupBody">
      <button data-edit="build"></button>
      <button data-edit="arcana"></button>
      <button data-edit="spell"></button>
    </section>
    <footer><button data-reset>Recommended</button><button data-edit="order">Skill order</button><button class="gold">Save and use</button></footer>
  </section>`
  const $=s=>dialog.querySelector(s)
  const tabs=[...dialog.querySelectorAll('nav button')]
  function render(){
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',selected===i))
    const page=pages[selected],key=spellFor(hero,page),spell=commonSkills[key]
    const gear=plan(hero,page),runes=pageFor(hero,page.arcana)
    $('[data-edit=build]').innerHTML=`<b>Equipment <small>${price(gear)} gold</small></b>${gearStrip(gear)}`
    const names=runes.flatMap((n,i)=>n?[`${arcana[i][0]} ×${n}`]:[])
    $('[data-edit=arcana]').innerHTML=`<b>Arcana <small>Lv. 150</small></b>
      <strong>${names.join(' · ')}</strong><small>${summary(bonuses(runes)).map(pair=>pair.join(' ')).join(' · ')}</small>`
    $('[data-edit=spell]').innerHTML=`<b>Common skill</b><img alt="" src="assets/skills/common-${key}.png">
      <strong>${spell.name}</strong><small>${spell.cd}s cooldown</small>`
  }
  tabs.forEach((b,i)=>b.onclick=()=>{selected=i;render()})
  $('.loadouts').onkeydown=e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return
    if(e.key.toLowerCase()==='p'&&!e.repeat){$('[data-edit=popular]').click();return}
    let next
    if(/^[1-3]$/.test(e.key))next=Number(e.key)-1
    else if(tabs.includes(e.target)&&['ArrowLeft','ArrowRight'].includes(e.key))
      next=(selected+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length
    if(next==null)return
    e.preventDefault()
    tabs[next].click()
    tabs[next].focus()
  }
  $('.loadouts').onclick=e=>{
    const kind=e.target.closest('button')?.dataset.edit
    if(!kind)return
    const page=pages[selected],child=document.createElement('dialog')
    document.body.append(child)
    child.onclose=()=>{child.remove();render()}
    if(kind==='popular')browsePopular(child,hero,setup=>Object.assign(page,setup),selected)
    if(kind==='order')editOrder(child,hero,page)
    if(kind==='build')equipment(child,page,{hero,prepare:true,common:spellFor(hero,page),onSave:()=>{},onClose:()=>child.close()})
    if(kind==='arcana')editArcana(child,hero,page.arcana,()=>{})
    if(kind==='spell')chooseLoadoutSpell(child,hero,page)
  }
  $('header [aria-label=Cancel]').onclick=()=>dialog.close()
  $('[data-reset]').onclick=()=>{
    pages[selected]={builds:{},arcana:{},spells:{}}
    render()
  }
  $('.gold').onclick=()=>{
    applyLoadout(hero,settings,pages,selected)
    save()
    dialog.close()
  }
  render()
  dialog.showModal()
  tabs[active].focus()
}
