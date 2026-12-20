import {heroes} from './heroes.js'
import {galleryStats,sortedHeroes} from './gallery.js'

// Keep canonical roster entries. A match record may contain an off-lane copy.
export function wantedHeroes(ids){
  if(!Array.isArray(ids))return []
  return [...new Set(ids)].map(id=>heroes.find(h=>h.id===id)).filter(Boolean).slice(0,3)
}

export function frequentHeroes(reports){
  return sortedHeroes(galleryStats(reports,{}),'games').filter(row=>row.games)
    .slice(0,3).map(row=>heroes[row.index])
}

export function replaceWanted(list,slot,hero){
  if(!heroes.includes(hero)||!Number.isInteger(slot)||slot<0||slot>2)return list
  const next=[...list],i=list.indexOf(hero)
  if(i!==-1)next[i]=list[slot]
  next[slot]=hero
  return next.filter(Boolean)
}
