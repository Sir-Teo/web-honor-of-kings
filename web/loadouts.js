import {skillOrder} from './skill-order.js'
import {commonSkills,recommended} from './common.js'
import {buildFor} from './equipment.js'
import {pageFor} from './arcana.js'

export const loadoutCount=3
const valid=n=>Number.isInteger(n)&&n>=0&&n<loadoutCount
export function activeLoadout(hero,settings){
  const n=settings.loadouts?.[hero.id]?.active
  return valid(n)?n:0
}
export function spellFor(hero,settings){
  const key=settings?.spells?.[hero.id]
  return typeof key==='string'&&Object.hasOwn(commonSkills,key)?key:recommended(hero)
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
