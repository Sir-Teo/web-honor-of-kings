import {items,indexOf,nextBuildItem,plannedGear} from './equipment.js'
import {loadoutCount,matchBuild,shopSlot,selectShopSlot} from './loadouts.js'
import {art} from './heroes.js'

export {plannedGear}

function presetCard(player,settings,slot){
  const ids=matchBuild(player,settings,slot)
  const plan=plannedGear(player,ids)
  const gear=plan.map(({item,owned,exhausted})=>{
    const name=item.name+(owned?' (owned)':'')+(exhausted?' · No revives left':'')
    return `<img src="${item.icon}" class="${owned?'held':''}" alt="${name}" title="${name}">`
  }).join('')
  const next=nextBuildItem(player,ids)
  const offer=next?.offer
  const target=offer||next
  const hint=target?(offer?'Buy now':'Save for')+' · '+items[target.i].name+' · '+(offer?.cost??next.deal.cost)+' gold':
    player.bag.length===6?'Inventory full':'No available purchases'
  const current=slot===shopSlot(player,settings)
  return `<span>Loadout ${slot+1}${current?' · In use':''}</span>
    <span class="presetGear">${gear}</span>
    <small>${hint}${plan.some(p=>p.exhausted&&!p.owned)?' · Sanctuary spent':''}</small>`
}

export function shopPresets(player,settings,onSelect,status){
  const dialog=document.createElement('dialog')
  dialog.className='shopPresets'
  dialog.setAttribute('aria-label','Quick Buy presets')
  dialog.innerHTML=`<header><img src="${art(player.hero)}" alt="">
    <div><h2>${player.hero.name} · Quick Buy</h2>
    <small>Choose a build for this match. Green borders mark owned items.</small></div>
    <button aria-label="Close presets">×</button></header>
    ${player.preorder?`<p>Preorder first · ${items[indexOf(player.preorder)].name}</p>`:''}
    <section>${Array.from({length:loadoutCount},(_,i)=>
      `<button aria-pressed="${i===shopSlot(player,settings)}">${presetCard(player,settings,i)}</button>`).join('')}</section>`
  const buttons=[...dialog.querySelectorAll('section button')]
  const choose=i=>{
    selectShopSlot(player,settings,i)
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
  if(status){
    const line=document.createElement('span')
    dialog.querySelector('header small').after(line)
    status.watch(line)
  }
  dialog.showModal()
  buttons[shopSlot(player,settings)].focus()
  return ()=>{
    if(!dialog.open)return
    if(!player.preorder)dialog.querySelector('p')?.remove()
    buttons.forEach((button,i)=>button.innerHTML=presetCard(player,settings,i))
  }
}
