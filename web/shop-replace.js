import {items,quote,resale,replaceGear} from './equipment.js'
import {bindItemClock} from './item-cooldown.js'
import {changeSummary} from './gear-change.js'

// Keep confirmation separate from the running catalog. A live purchase can
// replace the underlying buttons while the player is choosing a sale.
export function chooseReplacement(player,i,ready,done,status,game){
  const bag=player.bag.slice(),item=items[i],price=quote(player,i).cost
  const dialog=document.createElement('dialog')
  dialog.className='gearReplace'
  dialog.setAttribute('aria-labelledby','replaceTitle')
  dialog.innerHTML=`<header><i class="gearClock"><img src="${item.icon}" alt=""></i>
      <div><small>Inventory full</small><h2 id="replaceTitle">Buy ${item.name}</h2></div>
      <b>${price} gold</b></header>
    <div class="salePrompt">Choose an item to sell <span></span></div>
    <section>${bag.map((k,n)=>`<button aria-pressed="false" aria-keyshortcuts="${n+1}" ${k===i?'disabled':''}>
      <i class="gearClock"><img src="${items[k].icon}" alt=""></i><span>${items[k].name}</span>
      <b>${k===i?'Same item':'+'+resale(k)+' gold'}</b><small></small></button>`).join('')}</section>
    <div role="status"><p></p><div class="gearDelta"></div></div>
    <footer><button autofocus>Cancel</button><button class="gold" disabled>Sell &amp; buy</button></footer>`
  const choices=[...dialog.querySelectorAll('section button')]
  const cancel=dialog.querySelector('footer button')
  let confirm=dialog.querySelector('footer .gold')
  const balance=dialog.querySelector('.salePrompt span'),summary=dialog.querySelector('p')
  const delta=dialog.querySelector('.gearDelta')
  let selected=-1,stale=false
  const clocks=[item,...bag.map(k=>items[k])]
  const timers=[...dialog.querySelectorAll('.gearClock')].map((icon,n)=>bindItemClock(game,icon,clocks[n])).filter(Boolean)
  function refreshClocks(){
    if(dialog.open&&!stale)for(const update of timers)update()
  }
  function update(){
    if(!dialog.open||stale)return
    const gold=Math.floor(player.gold)
    balance.textContent=gold+' gold'
    const deal=quote(player,i)
    if(player.bag.length!==bag.length||bag.some((k,n)=>player.bag[n]!==k)||!deal.needsSlot){
      stale=true
      confirm.disabled=true
      for(const button of choices)button.disabled=true
      summary.textContent='Inventory changed. Return to the shop to review it.'
      delta.replaceChildren()
      cancel.textContent='Back'
      cancel.focus()
      return
    }
    for(const [n,button] of choices.entries()){
      if(bag[n]===i)continue
      const left=gold+resale(bag[n])-price
      button.setAttribute('aria-pressed',selected===n)
      button.classList.toggle('short',left<0)
      button.querySelector('small').textContent=left<0?'Need '+(-left)+' more':left+' left'
    }
    const k=bag[selected],left=selected<0?0:gold+resale(k)-price
    confirm.disabled=selected<0||left<0
    summary.textContent=selected<0?'Selling returns 60% of the item price.':
      'Sell '+items[k].name+' for '+resale(k)+' gold · '+(left<0?(-left)+' gold short':left+' gold left')
    if(selected>=0){
      const html=changeSummary(player,i,deal,selected)
      if(delta.innerHTML!==html)delta.innerHTML=html
    }
  }
  // A native click can follow a press on a disabled button after income
  // arrives. A slot shortcut can also change the sale during that press.
  let pressed
  dialog.onpointerdown=e=>{
    if(e.isPrimary&&!e.button)pressed=e.target.closest('button:enabled')
  }
  dialog.onpointercancel=e=>{if(e.isPrimary)pressed=null}
  choices.forEach((button,n)=>button.onclick=()=>{
    // Both a native press and a second thumb belong to the original sale.
    if(selected!==n&&selected>=0){
      const next=confirm.cloneNode(true)
      next.onclick=confirm.onclick
      confirm.replaceWith(next)
      confirm=next
    }
    selected=n
    update()
  })
  cancel.onclick=()=>dialog.close()
  confirm.onclick=e=>{
    if(e.detail&&pressed!==confirm)return
    pressed=null
    if(stale||!dialog.open||!ready(e)||!dialog.open)return
    if(!replaceGear(player,i,selected,bag))return update()
    dialog.close()
    done()
  }
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&/^[1-6]$/.test(e.key)){
      e.preventDefault()
      const choice=choices[Number(e.key)-1]
      choice.click()
      choice.focus()
    }
  }
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  status?.watch(dialog.querySelector('header small'))
  dialog.showModal()
  update()
  return {update,refreshClocks,close:()=>dialog.close(),get open(){return dialog.open}}
}
