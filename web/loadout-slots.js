// Shared by the lobby save path and the loadout editor. Keep the item and
// combat catalogs out of the lobby until a screen actually needs them.
export const loadoutFields=['builds','arcana','spells','orders']
export const loadoutCount=3
export const validSlot=n=>Number.isInteger(n)&&n>=0&&n<loadoutCount
export function activeLoadout(hero,settings){
  const n=settings.loadouts?.[hero.id]?.active
  return validSlot(n)?n:0
}

export function applyLoadout(hero,settings,pages,active){
  if(!validSlot(active)||pages.length!==loadoutCount)return false
  const id=hero.id
  for(const key of loadoutFields){
    const value=pages[active][key]?.[id]
    settings[key]??={}
    if(value==null)delete settings[key][id]
    else settings[key][id]=Array.isArray(value)?value.slice():value
  }
  settings.loadouts??={}
  settings.loadouts[id]={active,slots:pages.map((page,i)=>i===active?null:structuredClone(page))}
  return true
}

// The active slot lives in the profile's top-level maps. Compare each
// logical slot before moving the selected one back to those maps.
export function mergeLoadout(id,before,edited,latest){
  const hero={id}
  const previous=activeLoadout(hero,before),local=activeLoadout(hero,edited)
  const remote=activeLoadout(hero,latest)
  const pages=Array.from({length:loadoutCount},(_,i)=>{
    const prior=i===previous?before:before.loadouts[id]?.slots?.[i]
    const current=i===local?edited:edited.loadouts[id]?.slots?.[i]
    const saved=i===remote?latest:latest.loadouts[id]?.slots?.[i]
    const page={builds:{},spells:{},arcana:{}}
    for(const field of loadoutFields){
      const value=current?.[field]?.[id]
      const changed=JSON.stringify(value)!==JSON.stringify(prior?.[field]?.[id])
      const next=changed?value:saved?.[field]?.[id]
      if(next!=null)page[field]={[id]:next}
    }
    return page
  })
  applyLoadout(hero,latest,pages,local===previous?remote:local)
}
