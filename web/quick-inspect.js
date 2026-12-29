import {bindItemClock} from './item-cooldown.js'
import {items,quote} from './equipment.js'
import {changeSummary} from './gear-change.js'
import {inspectionMeter} from './skill-tip.js'
import {skillPress} from './assets/skill-controls.js'

// Use the shop's net comparison: an upgrade replaces its ingredients,
// and an exchange can remove stats even when its price is zero.
export function offerDetails(player,offer,target,seconds){
  const item=items[offer.i],deal=quote(player,offer.i)
  const cost=deal.swap?'Free exchange':offer.cost+' gold'
  const credit=item.price-offer.cost
  const goal=target!==offer.i?'Builds into '+items[target].name:
    player.preorder?'Preordered':'Planned item'
  // Hunting Knife's first purchase changes Smite and jungle income
  // without adding a single basic stat.
  const changes=item.jungle?.tier===1?'Smite Aura · +20% monster XP':changeSummary(player,offer.i,deal)
  const after=Math.floor(player.gold-offer.cost)
  const hint=seconds?'Auto-buy in '+seconds:'Release to close'
  return `<i class="gearClock"><img src="${item.icon}" alt=""></i><strong>${item.name}</strong><b>${cost}</b>
    <small>${goal}</small>
    <div class="gearDelta">${changes}</div>
    <footer><span>${credit&&!deal.swap?credit+' credit · ':''}${after} gold left</span><b>${hint}</b></footer>`
}

// The finger covers the live price. Keep auto-buy visible even before
// the full comparison opens, and show the credit-adjusted amount.
export function offerHint(offer,seconds){
  const price=offer.cost===0?'Free exchange':offer.cost+' gold'
  const action=seconds?'Auto-buy in '+seconds:'Hold to inspect'
  return {title:items[offer.i].name,hint:price+' · '+action}
}

export function quickInspection(root,game,buttons,shown){
  const player=game.player
  const hud=root.querySelector('#battleControls')
  const meter=inspectionMeter(hud,'Hold to inspect')
  const panel=document.createElement('aside')
  panel.id='quickInfo'
  panel.setAttribute('role','tooltip')
  panel.hidden=true
  hud.append(panel)
  let active
  function clear(){
    if(!active)return
    meter.hide()
    buttons[active.i].removeAttribute('aria-describedby')
    panel.hidden=true
    active=null
  }
  function start(i,e){
    clear()
    const press=active={i,offer:shown[i],deadline:e.timeStamp+skillPress.holdMs}
    return end=>{
      // Two thumbs can tap different prices. Keep each deadline even
      // when the other thumb has taken over the panel.
      if(active===press)clear()
      return !end||press.read||end.timeStamp>=press.deadline
    }
  }
  function update(now,target,refresh){
    if(!active)return
    const {i,offer,deadline}=active
    if(!offer||shown[i]!==offer)return clear()
    if(now<deadline)return meter.update(now,deadline,offerHint(offer,buttons[i].dataset.seconds))
    if(!panel.hidden&&!refresh)return active.clock?.()
    meter.hide()
    const html=offerDetails(player,offer,target,buttons[i].dataset.seconds)
    if(active.html!==html){
      active.html=html
      panel.innerHTML=html
      active.clock=bindItemClock(game,panel.querySelector('.gearClock'),items[offer.i])
    }else active.clock?.()
    if(panel.hidden){
      active.read=true
      panel.hidden=false
      buttons[i].setAttribute('aria-describedby',panel.id)
    }
  }
  return {start,update}
}
