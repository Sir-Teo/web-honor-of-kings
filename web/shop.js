import {heroes,art} from "./heroes.js"
import {buildFor,items,indexOf,quote,resale,sell,purchase} from './equipment.js'

const categories=['All','Physical','Magic','Defense','Boots','Roam','Jungle']
const icon=item=>`<img src="${item.icon}" alt="">`
export function equipment(dialog,settings,{player,hero=player?.hero,onSave,onClose,prepare=false,common=player?.common}){
  let category='All',selected=-1,editing=prepare,slot=0
  dialog.innerHTML=`<section class="equipment">
    <header><h2>Equipment</h2><strong></strong><button id="${player?'resume':'done'}" class="gold">${player?'Resume':'Done'}</button></header>
    <nav>${categories.map(c=>`<button>${c}</button>`).join('')}</nav>
    <div class="build" hidden>
      <img alt=""><select aria-label="Hero build">${(player||prepare?[hero]:heroes).map(h=>`<option value="${h.id}">${h.name}</option>`).join('')}</select>
      <div class="slots"></div><button id="resetBuild">Reset</button>
    </div>
    <section class="goods"></section>
    <footer></footer></section>`
  const $=s=>dialog.querySelector(s)
  const list=$('.goods'),footer=$('footer')
  $('header button').onclick=onClose
  const tabs=[...dialog.querySelectorAll('nav button')]
  tabs.forEach(b=>b.onclick=()=>{category=b.textContent;list.scrollTop=0;render()})
  const picker=$('.build select')
  picker.disabled=prepare
  picker.value=hero.id
  picker.onchange=()=>{hero=heroes.find(h=>h.id===Number(picker.value));slot=0;render()}
  $('#resetBuild').onclick=()=>{delete settings.builds[hero.id];onSave();slot=0;render()}
  function render(){
    const plan=buildFor(hero,settings.builds,common)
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
    const order=items.map((item,i)=>i).filter(i=>category==='All'||items[i].category===category)
    if(buying&&order.includes(settings.order)){
      order.splice(order.indexOf(settings.order),1);order.unshift(settings.order)
    }
    list.innerHTML=order.map(i=>{
      const item=items[i],deal=buying?quote(player,i):null
      const price=buying?deal.cost:item.price
      const unavailable=prepare&&item.jungle&&common!=='smite'
      const recipe=item.recipe.map(id=>items[indexOf(id)].name).join(' + ')
      const attrs=editing?`data-gear="${item.id}" aria-pressed="${item.id===plan[slot]}"`:buying?'data-buy="'+i+'"'+(deal.affordable?'':' disabled'):'data-order="'+i+'" aria-pressed="'+(settings.order===i)+'"'
      return `<button ${attrs} ${unavailable?'disabled':''} class="${!editing&&settings.order===i?'preferred':''}">
        ${icon(item)}<span>${item.name}<b>${price} gold</b><small>${unavailable?'Requires Smite':item.note}</small>
        ${recipe?`<small>Build from ${recipe}</small>`:''}
        ${deal?.swapWait?'<small>Switch in '+Math.ceil(deal.swapWait)+'s</small>':deal?.swap?'<small>Free switch · 300s cooldown</small>':deal?.used.length?`<small>Credit · ${item.price-price} gold</small>`:''}</span>
      </button>`
    }).join('')
    list.querySelectorAll('button').forEach((b,n)=>b.onclick=()=>{
      const i=order[n]
      if(editing){
        const group=items[i].category
        if(['Boots','Roam','Jungle'].includes(group)){
          const prior=plan.findIndex(id=>group==='Boots'?items[indexOf(id)].stats.move:items[indexOf(id)].jungle||items[indexOf(id)].roam)
          if(prior>=0)plan[prior]=plan[slot]
        }
        plan[slot]=items[i].id
        settings.builds[hero.id]=plan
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
      footer.innerHTML=`<p>Slot ${slot+1} · ${items[indexOf(plan[slot])].name}</p>Choose an item to replace this slot.`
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
    if(!item)footer.prepend(toggle)
    footer.querySelectorAll('.inventory [aria-label]').forEach((b,slot)=>b.onclick=()=>{
      selected=slot===selected?-1:slot;render()
    })
    if(item)$('#sell').onclick=()=>{sell(player,selected);selected=-1;render()}
  }
  render()
  if(!dialog.open)dialog.showModal()
}
