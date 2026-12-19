import {skillOrder} from './skill-order.js'
import {selectedSpell} from './common.js'
import {buildFor,items,indexOf} from './equipment.js'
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
    if(source?.orders?.[id])page.orders={[id]:skillOrder(hero,source)}
    page.spells[id]=spellFor(hero,source)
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
  settings.loadouts[id]={active,slots:pages.map((page,i)=>i===active?null:page)}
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
  const spell=bag.some(i=>items[i].jungle)?'smite':spellFor(hero,page)
  const old=buildFor(hero,page.builds,spellFor(hero,page))
  const remaining=old.slice()
  for(const id of ids){
    const i=remaining.indexOf(id)
    if(i>=0)remaining.splice(i,1)
  }
  for(const id of remaining){
    if(ids.length===6)break
    if(group(id)&&ids.some(k=>group(k)===group(id)))continue
    ids.push(id)
  }
  if(ids.length!==6||['boots','role'].some(kind=>ids.filter(id=>group(id)===kind).length>1))return null
  return {ids,old,spell}
}

export function storeBuild(hero,settings,slot,bag){
  if(!valid(slot))return false
  const id=hero.id,active=activeLoadout(hero,settings)
  const plan=copiedBuild(hero,bag,loadoutPages(hero,settings)[slot])
  if(!plan)return false
  let target=settings
  if(slot!==active){
    settings.loadouts??={}
    const slots=Array.from({length:loadoutCount},(_,i)=>settings.loadouts[id]?.slots?.[i]??null)
    settings.loadouts[id]={active,slots}
    target=slots[slot]={...slots[slot]}
  }
  target.builds={...target.builds,[id]:plan.ids}
  if(bag.some(i=>items[i].jungle))target.spells={...target.spells,[id]:plan.spell}
  return true
}
