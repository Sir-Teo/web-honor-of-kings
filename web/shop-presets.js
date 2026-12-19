import {items,indexOf,nextBuildItem} from './equipment.js'
import {loadoutCount,matchBuild,shopSlot} from './loadouts.js'
import {art} from './heroes.js'

function presetCard(player,settings,slot){
  const ids=matchBuild(player,settings,slot)
  const held=player.bag.slice()
  const gear=ids.map(id=>{
    const i=indexOf(id),item=items[i],owned=held.indexOf(i)
    if(owned>=0)held.splice(owned,1)
    return `<img src="${item.icon}" class="${owned>=0?'held':''}" alt="${item.name}${owned>=0?' (owned)':''}" title="${item.name}">`
  }).join('')
  const next=nextBuildItem(player,ids)
  const offer=next?.offer
  const target=offer||next
  const hint=target?(offer?'Buy now':'Save for')+' · '+items[target.i].name+' · '+(offer?.cost??next.deal.cost)+' gold':
    player.bag.length===6?'Inventory full':'No available purchases'
  const current=slot===shopSlot(player,settings)
  return `<button aria-pressed="${current}">
    <span>Loadout ${slot+1}${current?' · In use':''}</span>
    <span class="presetGear">${gear}</span>
    <small>${hint}</small>
  </button>`
}

export function shopPresets(player,settings,onSelect){
  const dialog=document.createElement('dialog')
  dialog.className='shopPresets'
  dialog.setAttribute('aria-label','Quick Buy presets')
  dialog.innerHTML=`<header><img src="${art(player.hero)}" alt="">
    <div><h2>${player.hero.name} · Quick Buy</h2>
    <small>Choose a build for this match. Green borders mark owned items.</small></div>
    <button aria-label="Close presets">×</button></header>
    ${player.preorder?`<p>Preorder first · ${items[indexOf(player.preorder)].name}</p>`:''}
    <section>${Array.from({length:loadoutCount},(_,i)=>presetCard(player,settings,i)).join('')}</section>`
  const buttons=[...dialog.querySelectorAll('section button')]
  const choose=i=>{
    player.shopSlot=i
    dialog.close()
    onSelect()
  }
  buttons.forEach((b,i)=>b.onclick=()=>choose(i))
  dialog.querySelector('header button').onclick=()=>dialog.close()
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
    if(/^[123]$/.test(e.key)){
      e.preventDefault()
      choose(Number(e.key)-1)
    }
    const step=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0
    if(step){
      e.preventDefault()
      buttons[(buttons.indexOf(document.activeElement)+step+buttons.length)%buttons.length].focus()
    }
  }
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
  buttons[shopSlot(player,settings)].focus()
}
