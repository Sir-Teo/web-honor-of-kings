import {skillOrder} from './skill-order.js'
import {skillCooldown} from './skill-cooldown.js'
import {skillDetails} from './skill-details.js'
import {pageFor,bonuses} from './arcana.js'
import {refreshGear} from './equipment.js'
import {shadowCooldown} from './gao.js'

export function previewRanks(hero,settings,withArcana=true){
  const arcana=withArcana?pageFor(hero,settings.arcana):null
  const u={hero,arcana,arcanaStats:arcana?bonuses(arcana):{},bag:[],ranks:[0,0,0],
    hp:hero.hp,max:hero.hp,mana:hero.mana,maxMana:hero.mana}
  const rows=[[],[],[]]
  if(hero.id===153)rows.push([])
  for(const [step,i] of skillOrder(hero,settings).entries()){
    u.level=step+1
    u.ranks[i]++
    refreshGear(u)
    rows[i].push({level:u.level,rank:u.ranks[i],cooldown:skillCooldown(u,i,0),details:skillDetails(u,i,0)})
  }
  // Shadow is learned automatically and scales with the ultimate.
  if(hero.id===153){
    for(const [rank,level] of [1,...rows[2].map(row=>row.level)].entries()){
      rows[3].push({rank:rank+1,level,cooldown:shadowCooldown({ranks:[0,0,rank]}),
        details:[rank?'Ultimate rank '+rank:'Starting skill']})
    }
  }
  return rows
}
