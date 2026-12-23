import {items,indexOf,purchase,quickStatus,liveQuickStatus} from './equipment.js'
import {secondsLeft} from './match-clock.js'
import {matchBuild} from './loadouts.js'

export function openingOfferIcons(player,settings){
  return quickStatus(player,matchBuild(player,settings)).offers.map(({i})=>items[i].icon)
}

// Both buttons use the same ordered recipe as auto-buy. Recheck the
// displayed price on release in case a countdown just spent the gold.
export function quickBuy(root,game,settings,beforeCommand,bindCommand){
  const player=game.player
  const shop=root.querySelector('#shop'),total=shop.querySelector('b')
  const label=shop.getAttribute('aria-label'),title=shop.title
  const buttons=[...root.querySelectorAll('#purchaseArea button')]
  const same=(a,b)=>a?.i===b?.i&&a?.cost===b?.cost
  let shown=[],inventory,preorder,gold,blocked=null
  function refresh(full=true){
    const balance=Math.floor(player.gold)
    // A payout or automatic purchase can unlock another tap between
    // normal HUD updates. Leave unchanged frames free of recipe work.
    if(!full&&balance===gold&&player.bag===inventory&&player.preorder===preorder)return
    if(balance!==gold){
      total.textContent=balance
      gold=balance
    }
    const {offers:next,blocked:missing}=liveQuickStatus(player,matchBuild(player,settings))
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
    // Each purchase replaces the bag, even when the next copy has the
    // same icon and price. Give it a fresh identity for held presses.
    const newBag=player.bag!==inventory,ordered=player.preorder!==preorder
    inventory=player.bag
    preorder=player.preorder
    buttons.forEach((button,i)=>{
      const offer=next[i],changed=!same(shown[i],offer)
      if(newBag||ordered||changed)shown[i]=offer
      // Don't detach the touch target when only the other slot changes.
      if(!changed&&!ordered)return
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
    if(!offer||!beforeCommand(e))return
    if(inventory===player.bag&&same(quickStatus(player,matchBuild(player,settings)).offers[i],offer))purchase(player,offer.i)
    refresh()
  }
  buttons.forEach((button,i)=>{
    bindCommand(button,(e,pressed)=>{
      if(pressed===shown[i])buy(i,e)
    },()=>shown[i])
  })
  return {refresh,buy}
}
