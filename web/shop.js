import {items,indexOf,quote,resale,sell,purchase} from './equipment.js'

const categories=['All','Physical','Magic','Defense','Boots']
const icon=item=>`<img src="${item.icon}" alt="">`
export function equipment(dialog,settings,{player,onSave,onClose}){
  let category='All',selected=-1
  dialog.innerHTML=`<section class="equipment">
    <header><h2>Equipment</h2><strong></strong><button id="${player?'resume':'done'}" class="gold">${player?'Resume':'Done'}</button></header>
    <nav>${categories.map(c=>`<button>${c}</button>`).join('')}</nav>
    <section class="goods"></section>
    <footer></footer></section>`
  const $=s=>dialog.querySelector(s)
  const list=$('.goods'),footer=$('footer')
  $('header button').onclick=onClose
  const tabs=[...dialog.querySelectorAll('nav button')]
  tabs.forEach(b=>b.onclick=()=>{category=b.textContent;list.scrollTop=0;render()})
  function render(){
    $('header strong').textContent=player?Math.floor(player.gold)+' gold':''
    tabs.forEach(b=>b.setAttribute('aria-pressed',b.textContent===category))
    const order=items.map((item,i)=>i).filter(i=>category==='All'||items[i].category===category)
    if(player&&order.includes(settings.order)){
      order.splice(order.indexOf(settings.order),1);order.unshift(settings.order)
    }
    list.innerHTML=order.map(i=>{
      const item=items[i],deal=player&&quote(player,i)
      const price=player?deal.cost:item.price
      const recipe=item.recipe.map(id=>items[indexOf(id)].name).join(' + ')
      const attrs=player?'data-buy="'+i+'"'+(deal.affordable?'':' disabled'):'data-order="'+i+'" aria-pressed="'+(settings.order===i)+'"'
      return `<button ${attrs} class="${settings.order===i?'preferred':''}">
        ${icon(item)}<span>${item.name}<b>${price} gold</b><small>${item.note}</small>
        ${recipe?`<small>Build from ${recipe}</small>`:''}
        ${deal?.used.length?`<small>Credit · ${item.price-price} gold</small>`:''}</span>
      </button>`
    }).join('')
    list.querySelectorAll('button').forEach((b,n)=>b.onclick=()=>{
      const i=order[n]
      if(player){purchase(player,i);selected=-1}
      else{settings.order=settings.order===i?-1:i;onSave()}
      render()
    })
    if(!player){
      footer.innerHTML='<p>'+(items[settings.order]?'Preferred item · '+items[settings.order].name:'Choose an item to highlight in the battle shop.')+'</p>'
      return
    }
    const item=items[player.bag[selected]]
    footer.innerHTML=`<p>${player.bag.length}/6 · ${item?item.name:player.bag.map(i=>items[i].name).join(' · ')||'Inventory'}</p>
    <div class="inventory">${Array.from({length:6},(_,slot)=>{
      const entry=items[player.bag[slot]]
      return entry?`<button aria-label="${entry.name}" aria-pressed="${selected===slot}">${icon(entry)}</button>`:'<span></span>'
    }).join('')}${item?`<button id="sell">Sell +${resale(player.bag[selected])}</button>`:''}</div>`
    footer.querySelectorAll('.inventory [aria-label]').forEach((b,slot)=>b.onclick=()=>{
      selected=slot===selected?-1:slot;render()
    })
    if(item)$('#sell').onclick=()=>{sell(player,selected);selected=-1;render()}
  }
  render()
  if(!dialog.open)dialog.showModal()
}
