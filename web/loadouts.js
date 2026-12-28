import {validOrder} from './skill-order.js'
import {selectedSpell} from './common.js'
import {buildFor,items,indexOf,validBuild} from './equipment.js'
import {pageFor} from './arcana.js'

export const loadoutCount=3
const valid=n=>Number.isInteger(n)&&n>=0&&n<loadoutCount
export function activeLoadout(hero,settings){
  const n=settings.loadouts?.[hero.id]?.active
  return valid(n)?n:0
}
export function spellFor(hero,settings){
  return selectedSpell(hero,settings?.spells)
}

// The existing lobby, draft shortcuts and in-match shop all edit the active
// setup directly. Keep only inactive slots in the additional preference data.
export function loadoutPages(hero,settings){
  const id=hero.id,active=activeLoadout(hero,settings)
  return Array.from({length:loadoutCount},(_,i)=>{
    const source=i===active?settings:settings.loadouts?.[id]?.slots?.[i]
    const page={builds:{},spells:{},arcana:{}}
    if(source?.builds?.[id])page.builds[id]=buildFor(hero,source.builds)
    if(source?.arcana?.[id])page.arcana[id]=pageFor(hero,source.arcana)
    const order=source?.orders?.[id]
    if(validOrder(order))page.orders={[id]:order.slice()}
    // An absent spell follows the lane, even if an explicit choice would match today.
    if(source?.spells?.[id]!=null)page.spells[id]=spellFor(hero,source)
    return page
  })
}

export function applyLoadout(hero,settings,pages,active){
  if(!valid(active)||pages.length!==loadoutCount)return false
  const id=hero.id
  for(const key of ['builds','arcana','spells','orders']){
    const value=pages[active][key]?.[id]
    settings[key]??={}
    if(value==null)delete settings[key][id]
    else settings[key][id]=Array.isArray(value)?value.slice():value
  }
  settings.loadouts??={}
  settings.loadouts[id]={active,slots:pages.map((page,i)=>i===active?null:structuredClone(page))}
  return true
}

// Match inventories use catalog indices. Saved loadouts use stable item IDs.
// Prefer each copied item over one identical entry in the old plan.
export function copiedBuild(hero,bag,page){
  if(!bag.length||bag.length>6||bag.some(i=>!items[i]))return null
  const ids=bag.map(i=>items[i].id)
  const group=id=>{
    const item=items[indexOf(id)]
    return item.stats.move?'boots':item.jungle||item.roam?'role':null
  }
  const selected=spellFor(hero,page)
  const spell=bag.some(i=>items[i].jungle)?'smite':selected
  const old=buildFor(hero,page.builds,selected)
  const remaining=old.slice()
  for(const id of ids){
    const i=remaining.indexOf(id)
    if(i>=0)remaining.splice(i,1)
  }
  for(const id of remaining){
    if(ids.length===6)break
    const kind=group(id)
    if(kind&&ids.some(k=>group(k)===kind))continue
    ids.push(id)
  }
  if(!validBuild(ids))return null
  return {ids,old,spell}
}

export function storeBuild(hero,settings,slot,bag){
  if(!valid(slot))return false
  const id=hero.id,active=activeLoadout(hero,settings)
  const plan=copiedBuild(hero,bag,loadoutPages(hero,settings)[slot])
  if(!plan)return false
  const target=buildTarget(settings,id,slot,active)
  target.builds={...target.builds,[id]:plan.ids}
  if(bag.some(i=>items[i].jungle))target.spells={...target.spells,[id]:plan.spell}
  return true
}

function buildTarget(settings,id,slot,active){
  if(slot===active)return settings
  settings.loadouts??={}
  const slots=Array.from({length:loadoutCount},(_,i)=>settings.loadouts[id]?.slots?.[i]??null)
  settings.loadouts[id]={active,slots}
  return slots[slot]={...slots[slot]}
}

// The match selects only the equipment plan. Read it live so edits and
// scoreboard copies take effect without changing the pre-match selection.
export function shopSlot(player,settings){
  return valid(player.shopSlot)?player.shopSlot:activeLoadout(player.hero,settings)
}

export function matchBuild(player,settings,slot=shopSlot(player,settings)){
  const hero=player.hero
  const source=slot===activeLoadout(hero,settings)?settings:settings.loadouts?.[hero.id]?.slots?.[slot]
  return buildFor(hero,source?.builds,player.common)
}

// Invalidate immediately, even if the player switches back before
// the next simulation tick. Identical equipment keeps its countdown.
function checkOrder(player,settings){
  const order=player.autoOrder
  if(order&&matchBuild(player,settings).some((id,i)=>id!==order.ids[i]))player.autoOrder=null
}

export function selectShopSlot(player,settings,slot){
  player.shopSlot=slot
  checkOrder(player,settings)
}

export function editMatchBuild(player,settings,ids){
  const {hero}=player
  const target=buildTarget(settings,hero.id,shopSlot(player,settings),activeLoadout(hero,settings))
  target.builds={...target.builds}
  if(ids)target.builds[hero.id]=ids.slice()
  else delete target.builds[hero.id]
  checkOrder(player,settings)
}
