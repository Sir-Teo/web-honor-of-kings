import {items,indexOf,quote,purchase,quickStatus,liveQuickStatus} from './equipment.js'
import {secondsLeft} from './match-clock.js'
import {quickInspection} from './quick-inspect.js'
import {matchBuild} from './loadouts.js'

export function openingOfferIcons(player,settings){
  return quickStatus(player,matchBuild(player,settings)).offers.map(({i})=>items[i].icon)
}

// What will the first button sell at the next price threshold? Follow
// purchaseChoices' parent-first order on ties. Price each branch as a
// separate purchase, since it may use credit assigned to a sibling.
export function savingOffer(player,{offers,blocked,target}){
  if(offers.length)return
  // An upgrade can still consume a component at six slots. Leave the
  // blocked item on the gold bag until no such upgrade remains.
  if(target==null)return blocked==null?undefined:{i:blocked,full:true}
  let next
  function visit(i,parts){
    const deal=quote(player,i)
    if(deal.allowed&&(!next||deal.cost<next.cost))next={i,cost:deal.cost}
    for(const part of parts??deal.parts)if(!part.owned)visit(part.index,part.parts)
  }
  visit(target)
  return next
}

// Both buttons use the same ordered recipe as auto-buy. Recheck the
// displayed price on release in case a countdown just spent the gold.
export function quickBuy(root,game,settings,beforeCommand,bindCommand,openShop,buttonIcon){
  const player=game.player
  const shop=root.querySelector('#shop'),total=shop.querySelector('b')
  const label=shop.getAttribute('aria-label'),title=shop.title
  const buttons=[...root.querySelectorAll('#quick,#quickAlt')]
  const plan=root.querySelector('#quickPlan')
  const icon=plan.querySelector('img'),name=plan.querySelector('strong'),amount=plan.querySelector('b')
  const same=(a,b)=>a?.i===b?.i&&a?.cost===b?.cost
  let shown=[],inventory,preorder,gold,blocked=null
  const instruction='Hold to inspect on touch screens.'
  const inspection=quickInspection(root,player,buttons,shown)
  let waiting,previous,obscured=false
  function showPlan(status,changed){
    if(previous!==status||changed){
      previous=status
      const next=savingOffer(player,status)
      if(!next)waiting=null
      else{
        const item=items[next.i]
        if(changed||!same(waiting,next)||waiting.target!==status.target){
          waiting={...next,target:status.target}
          icon.src=item.icon
          name.textContent=item.name
          plan.classList.toggle('full',!!next.full)
          plan.classList.toggle('ordered',!!preorder)
        }
        const need=next.full?0:next.cost-gold
        const text=next.full?'Inventory full':'Need '+need+' gold'
        plan.style.setProperty('--saved',next.full?'1turn':gold/next.cost+'turn')
        amount.textContent=next.full?'Full':need
        const goal=status.target!==next.i&&!next.full?' · Builds into '+items[status.target].name:''
        plan.title='View recipe · '+item.name+' · '+text+goal
        plan.setAttribute('aria-label',plan.title)
      }
    }
    const hide=!waiting||obscured||settings.showNextItem===false
    if(plan.hidden!==hide)plan.hidden=hide
  }
  function refresh(full=true,route=obscured,now=performance.now()){
    const balance=Math.floor(player.gold)
    // A payout or automatic purchase can unlock another tap between
    // normal HUD updates. Leave unchanged frames free of recipe work.
    if(!full&&balance===gold&&player.bag===inventory&&player.preorder===preorder&&obscured===route)
      return inspection.update(now,previous?.target,false)
    obscured=route
    if(balance!==gold){
      total.textContent=balance
      gold=balance
    }
    const status=liveQuickStatus(player,matchBuild(player,settings))
    const {offers:next,blocked:missing}=status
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
      first.setAttribute('aria-description',(seconds?'Auto-buy in '+seconds+'. ':'')+instruction)
    }
    // Each purchase replaces the bag, even when the next copy has the
    // same icon and price. Give it a fresh identity for held presses.
    const newBag=player.bag!==inventory,ordered=player.preorder!==preorder
    inventory=player.bag
    preorder=player.preorder
    showPlan(status,newBag||ordered)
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
      button.innerHTML=`<span class="itemSlot"><b>${offer.cost}</b></span><span class="itemName">${item.name}</span>`
      button.firstElementChild.prepend(buttonIcon(item.icon))
    })
    inspection.update(now,status.target,true)
  }
  function buy(i,e){
    const offer=shown[i]
    if(!offer||!beforeCommand(e))return
    if(inventory===player.bag&&preorder===player.preorder&&
       same(quickStatus(player,matchBuild(player,settings)).offers[i],offer))purchase(player,offer.i)
    refresh()
  }
  // Never turn an inspection into a purchase, even if income makes
  // the item affordable while a finger is still on the screen.
  function inspect(e,pressed){
    if(!beforeCommand(e))return
    refresh(true,obscured)
    if(pressed&&(pressed!==waiting||plan.hidden))return
    openShop(waiting?.i??shown[0]?.i)
  }
  bindCommand(plan,(e,pressed)=>{
    if(pressed&&pressed===waiting)inspect(e,pressed)
  },()=>waiting)
  buttons.forEach((button,i)=>{
    button.setAttribute('aria-description',instruction)
    bindCommand(button,(e,pressed)=>{
      if(pressed===shown[i])buy(i,e)
    },()=>shown[i],e=>inspection.start(i,e))
  })
  return {refresh,buy,inspect}
}
