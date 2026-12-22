import {items,indexOf,purchase,quickStatus} from './equipment.js'
import {secondsLeft} from './match-clock.js'
import {matchBuild} from './loadouts.js'

// Both buttons use the same ordered recipe as auto-buy. Recheck the
// displayed price on release in case a countdown just spent the gold.
export function quickBuy(root,game,settings,beforeCommand){
  const player=game.player
  const shop=root.querySelector('#shop'),total=shop.querySelector('b')
  const label=shop.getAttribute('aria-label'),title=shop.title
  const buttons=[...root.querySelectorAll('#purchaseArea button')]
  const status=()=>quickStatus(player,matchBuild(player,settings))
  const same=(a,b)=>a?.i===b?.i&&a?.cost===b?.cost
  let shown=[],preorder,gold,blocked=null
  function refresh(){
    const balance=Math.floor(player.gold)
    if(balance!==gold){
      total.textContent=balance
      gold=balance
    }
    const {offers:next,blocked:missing}=status()
    if(blocked!==missing){
      blocked=missing
      const message=blocked==null?'':' · Inventory full · '+items[blocked].name
      shop.classList.toggle('blocked',blocked!=null)
      shop.setAttribute('aria-label',label+message)
      shop.title=title+message
    }
    const order=player.autoOrder
    const seconds=order&&same(order,next[0])?Math.max(1,secondsLeft(order.at,game.time))+'s':null
    const first=buttons[0]
    if(seconds!==first.getAttribute('data-seconds')){
      if(seconds)first.dataset.seconds=seconds
      else delete first.dataset.seconds
    }
    if(player.preorder===preorder&&buttons.every((_,i)=>same(shown[i],next[i])))return
    preorder=player.preorder
    shown=next
    buttons.forEach((button,i)=>{
      const offer=shown[i]
      button.hidden=!offer
      if(!offer)return
      const item=items[offer.i]
      button.classList.toggle('ordered',!!preorder)
      button.classList.toggle('exchange',offer.cost===0)
      const plan=preorder?'Preordered · '+items[indexOf(preorder)].name+' · ':''
      button.title=plan+item.name+' · '+item.note
      button.setAttribute('aria-label',offer.cost===0?`Exchange for ${item.name} at no cost`:`Buy ${item.name} for ${offer.cost} gold`)
      button.innerHTML=`<span class="itemSlot"><img src="${item.icon}" alt=""><b>${offer.cost}</b></span><span class="itemName">${item.name}</span>`
    })
  }
  function buy(i,e){
    const offer=shown[i]
    const bag=player.bag
    if(!offer||!beforeCommand(e))return
    if(bag===player.bag&&same(status().offers[i],offer))purchase(player,offer.i)
    refresh()
  }
  buttons.forEach((button,i)=>{
    let pressed
    button.onpointerdown=()=>{pressed=shown[i]}
    button.onpointercancel=()=>{pressed=null}
    button.onpointerup=e=>{
      // A second finger tapping during joystick movement gets no click.
      if(e.pointerType==='touch'&&!e.isPrimary&&same(pressed,shown[i])&&
        button.contains(document.elementFromPoint(e.clientX,e.clientY))){
        pressed=null
        buy(i,e)
      }
    }
    button.onclick=e=>{
      if(!e.detail||same(pressed,shown[i]))buy(i,e)
      pressed=null
    }
  })
  return {refresh,buy}
}
