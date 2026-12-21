import {items,quote,quickStatus} from './equipment.js'
import {matchBuild} from './loadouts.js'

// A bag slot reports ownership. A recipe reports the cost of buying one
// more copy, even when the same item is already in the bag.
export function gearReport(g,i,owned=false){
  const p=g.player,item=items[i]
  if(!item||g.practice||g.winner!==null)return
  const deal=quote(p,i)
  let state
  if(owned){
    if(!p.bag.includes(i))return
    state=p.inactiveRoam===item.id?'Inactive':'Equipped'
  }else if(deal.needsSlot)state='Inventory full'
  else if(deal.swapWait)state='Switch in '+Math.ceil(deal.swapWait)+'s'
  else if(!deal.allowed)return
  else if(deal.swap)state='Free switch ready'
  else if(deal.affordable)state='Can buy now'
  else state='Need '+Math.ceil(deal.cost-p.gold).toLocaleString('en-US')+' gold'
  const {name,icon:image}=item
  return {name,image,state,text:name+' · '+state}
}

export function nextGearReport(g){
  const p=g.player
  const {blocked,target}=quickStatus(p,matchBuild(p,g.settings))
  return gearReport(g,blocked??target)
}
