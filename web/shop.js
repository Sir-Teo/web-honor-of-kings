import {shopPresets} from './shop-presets.js'
import {shopSlot,matchBuild,editMatchBuild} from './loadouts.js'
import {actives,selectActive} from './active-items.js'
import {heroes,art} from "./heroes.js"
import {sanctuaryStatus} from './sanctuary.js'
import {buildFor,items,indexOf,quote,resale,sell,purchase,preorder} from './equipment.js'

const categories=['All','Physical','Magic','Defense','Boots','Roam','Jungle']
const icon=item=>`<img src="${item.icon}" alt="">`
export function equipment(dialog,settings,{player,time=0,hero=player?.hero,onSave,onClose,prepare=false,common=player?.common}){
  const note=item=>item.id===1337&&player?sanctuaryStatus(player,time)+' · '+item.note:item.note
  let focus=-1,scroll=0,origin=-1
  let category='All',selected=-1,editing=prepare,slot=0
  dialog.innerHTML=`<section class="equipment">
    <header><h2>Equipment</h2><strong></strong>${player?'<button id="shopPresets"></button>':''}<button id="${player?'resume':'done'}" class="gold">${player?'Resume':'Done'}</button></header>
    <nav>${categories.map(c=>`<button>${c}</button>`).join('')}</nav>
    <div class="build" hidden>
      <img alt=""><select aria-label="Hero build">${(player||prepare?[hero]:heroes).map(h=>`<option value="${h.id}">${h.name}</option>`).join('')}</select>
      <div class="slots"></div><button id="resetBuild">Reset</button>
    </div>
    <section class="goods"></section>
    <footer></footer></section>`
  const $=s=>dialog.querySelector(s)
  const list=$('.goods'),footer=$('footer')
  $('header .gold').onclick=onClose
  const presets=$('#shopPresets')
  if(presets){
    presets.title='P · Quick Buy presets'
    presets.setAttribute('aria-keyshortcuts','P')
    presets.onclick=()=>shopPresets(player,settings,()=>{
      slot=0
      render()
      presets.focus()
    })
    $('.equipment').onkeydown=e=>{
      if(e.key.toLowerCase()!=='p'||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
      e.preventDefault()
      presets.click()
    }
  }
  const tabs=[...dialog.querySelectorAll('nav button')]
  tabs.forEach(b=>b.onclick=()=>{category=b.textContent;focus=-1;list.scrollTop=0;render()})
  const picker=$('.build select')
  picker.disabled=prepare
  picker.value=hero.id
  picker.onchange=()=>{hero=heroes.find(h=>h.id===Number(picker.value));slot=0;render()}
  $('#resetBuild').onclick=()=>{
    if(player)editMatchBuild(player,settings,null)
    else delete settings.builds[hero.id]
    onSave();slot=0;render()
  }
  function inspect(i){
    if(focus<0){scroll=list.scrollTop;origin=i}
    focus=i
    render()
    list.scrollTop=0
    $('#recipeBack').focus({preventScroll:true})
  }
  function catalog(){
    focus=-1;render()
    list.scrollTop=scroll
    list.querySelector(`[data-recipe="${origin}"]`)?.focus({preventScroll:true})
  }
  function recipe(){
    const item=items[focus],deal=quote(player,focus)
    const queued=player.preorder===item.id
    const branch=({index,owned,credit,parts})=>{
      const part=items[index]
      return `<div class="branch"><button data-part="${index}" class="${owned?'held':''}">${icon(part)}
        <span>${part.name}<small>${owned?'Owned':(part.price-credit)+' gold'}</small></span></button>
        ${parts.length?`<div class="parts">${parts.map(branch).join('')}</div>`:''}</div>`
    }
    const upgrades=items.filter(other=>other.recipe.includes(item.id))
    const reason=deal.allowed?'':deal.locked?'Requires Pearl of Origin or 20:00':item.jungle&&player.common!=='smite'?'Requires Smite':
      deal.swapWait?'Switch in '+Math.ceil(deal.swapWait)+'s':deal.keep.length>=6?'Inventory full':
      item.stats.move?'Sell your current boots first':'Conflicting jungle or roaming equipment'
    list.innerHTML=`<section class="recipeInfo">
        <div>${icon(item)}<span>${item.name}<b>${deal.cost} gold</b></span></div>
        <p>${note(item)}</p>
        ${deal.used.length?`<p>Component credit · ${item.price-deal.cost} gold</p>`:''}
        <p>${reason||(queued?'Preordered for Quick Buy.':'Preorder to prioritize this item in Quick Buy.')}</p>
      </section>
      <section class="recipeTree">
        ${deal.parts.length?`<h3>${deal.swap?'Free switch':'Build from'}</h3><div class="parts">${deal.parts.map(branch).join('')}</div>`:''}
        ${upgrades.length?`<h3>Builds into</h3><div class="upgrades">${upgrades.map(other=>`<button data-part="${indexOf(other.id)}">${icon(other)}${other.name}</button>`).join('')}</div>`:''}
        ${!deal.parts.length&&!upgrades.length?'<p>Standalone item</p>':''}
      </section>`
    list.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>inspect(Number(b.dataset.part)))
    footer.innerHTML=`<div class="recipeActions"><button id="recipeBack">Back</button>
      <button id="preorder" ${!queued&&!deal.allowed?'disabled':''}>${queued?'Cancel order':player.preorder?'Replace order':'Preorder'}</button>
      <button id="buyPart" class="gold" ${deal.affordable?'':'disabled'}>${deal.swap?'Switch':'Buy · '+deal.cost}</button></div>`
    $('#recipeBack').onclick=catalog
    $('#preorder').onclick=()=>{
      preorder(player,queued?null:item.id)
      catalog()
    }
    $('#buyPart').onclick=()=>{if(purchase(player,focus)){selected=-1;catalog()}}
  }
  function render(){
    const plan=player?matchBuild(player,settings):buildFor(hero,settings.builds,common)
    if(presets)presets.textContent='Presets · '+(shopSlot(player,settings)+1)
    $('.build').hidden=!editing
    if(editing){
      $('.build img').src=art(hero)
      $('.slots').innerHTML=plan.map((id,n)=>{
        const item=items[indexOf(id)]
        return `<button aria-label="Slot ${n+1} · ${item.name}" aria-pressed="${slot===n}">${icon(item)}</button>`
      }).join('')
      dialog.querySelectorAll('.slots button').forEach((b,n)=>b.onclick=()=>{slot=n;render()})
    }
    const buying=player&&!editing
    $('header strong').textContent=player?Math.floor(player.gold)+' gold':''
    tabs.forEach(b=>b.setAttribute('aria-pressed',b.textContent===category))
    list.classList.toggle('recipe',focus>=0)
    if(focus>=0)return recipe()
    const order=items.map((item,i)=>i).filter(i=>category==='All'||items[i].category===category)
    if(buying&&order.includes(settings.order)){
      order.splice(order.indexOf(settings.order),1);order.unshift(settings.order)
    }
    list.innerHTML=order.map(i=>{
      const item=items[i],deal=buying?quote(player,i):null
      const price=buying?deal.cost:item.price
      const unavailable=(prepare||player&&editing)&&item.jungle&&common!=='smite'
      const recipe=item.recipe.map(id=>items[indexOf(id)].name).join(' + ')
      const attrs=editing?`data-gear="${item.id}" aria-pressed="${item.id===plan[slot]}"`:buying?'data-buy="'+i+'"'+(deal.affordable?'':' disabled'):'data-order="'+i+'" aria-pressed="'+(settings.order===i)+'"'
      const card=`<button ${attrs} ${unavailable?'disabled':''} class="${!editing&&settings.order===i?'preferred':''}">
        ${icon(item)}<span>${item.name}<b>${price} gold</b><small>${unavailable?'Requires Smite':note(item)}</small>
        ${recipe?`<small>Build from ${recipe}</small>`:''}
        ${deal?.locked?'<small>Unlocks at 20:00 · Pearl of Origin</small>':deal?.swapWait?'<small>Switch in '+Math.ceil(deal.swapWait)+'s</small>':deal?.swap?'<small>Free switch · 300s cooldown</small>':deal?.used.length?`<small>Credit · ${item.price-price} gold</small>`:''}</span>
      </button>`
      if(!buying)return card
      const queued=player.preorder===item.id
      return `<article>${card}<button data-recipe="${i}" aria-label="Recipe · ${item.name}" class="${queued?'ordered':''}">${queued?'Preordered':'Recipe'}</button></article>`
    }).join('')
    list.querySelectorAll('[data-recipe]').forEach(b=>b.onclick=()=>inspect(Number(b.dataset.recipe)))
    list.querySelectorAll('button:not([data-recipe])').forEach((b,n)=>b.onclick=()=>{
      const i=order[n]
      if(editing){
        const group=items[i].category
        if(['Boots','Roam','Jungle'].includes(group)){
          const prior=plan.findIndex(id=>group==='Boots'?items[indexOf(id)].stats.move:items[indexOf(id)].jungle||items[indexOf(id)].roam)
          if(prior>=0)plan[prior]=plan[slot]
        }
        plan[slot]=items[i].id
        if(player)editMatchBuild(player,settings,plan)
        else settings.builds[hero.id]=plan
        onSave()
      }else if(player){purchase(player,i);selected=-1}
      else{settings.order=settings.order===i?-1:i;onSave()}
      render()
    })
    const toggle=document.createElement('button')
    toggle.id='editBuild'
    toggle.textContent=editing?'Back': 'Edit build'
    toggle.onclick=()=>{editing=!editing;category='All';list.scrollTop=0;render()}
    if(editing){
      footer.innerHTML=`<p>Slot ${slot+1} · ${items[indexOf(plan[slot])].name}</p>${player?'Edits save to loadout '+(shopSlot(player,settings)+1)+'.':'Choose an item to replace this slot.'}`
      if(!prepare)footer.prepend(toggle)
      return
    }
    if(!player){
      footer.innerHTML='<p>'+(items[settings.order]?'Preferred item · '+items[settings.order].name:'Choose an item to highlight in the battle shop.')+'</p>'
      if(!prepare)footer.prepend(toggle)
      return
    }
    const item=items[player.bag[selected]]
    footer.innerHTML=`<p>${player.bag.length}/6 · ${item?item.name:player.bag.map(i=>items[i].name).join(' · ')||'Inventory'}</p>
    <div class="inventory">${Array.from({length:6},(_,slot)=>{
      const entry=items[player.bag[slot]]
      return entry?`<button aria-label="${entry.name}" aria-pressed="${selected===slot}">${icon(entry)}</button>`:'<span></span>'
    }).join('')}${item?`<button id="sell">Sell +${resale(player.bag[selected])}</button>`:''}</div>`
    if(!item){
      footer.prepend(toggle)
      if(player.preorder){
        const i=indexOf(player.preorder),order=document.createElement('button')
        order.id='currentOrder'
        order.textContent='Preordered · '+items[i].name
        order.onclick=()=>inspect(i)
        footer.querySelector('p').replaceWith(order)
      }
    }
    footer.querySelectorAll('.inventory [aria-label]').forEach((b,slot)=>b.onclick=()=>{
      selected=slot===selected?-1:slot;render()
    })
    if(item){
      const view=document.createElement('button')
      view.id='viewOwned'
      view.textContent='Recipe'
      view.onclick=()=>inspect(player.bag[selected])
      footer.prepend(view)
      if(actives[item.id]){
        const bind=document.createElement('button')
        bind.id='bindItem'
        bind.disabled=player.activeItem===item.id
        bind.textContent=bind.disabled?'Equipped':'Equip'
        bind.title='Assign '+actives[item.id].name+' to the active item button'
        bind.onclick=()=>{selectActive(player,item.id);render()}
        footer.prepend(bind)
      }
      $('#sell').onclick=()=>{sell(player,selected);selected=-1;render()}
    }
  }
  render()
  if(!dialog.open)dialog.showModal()
}
