import {rankCost,skillCost} from './skill-mana.js'
import {rankLevel,skillOrder} from './skill-order.js'
import {skillCooldown} from './skill-cooldown.js'
import {skillDetails,skillRanks} from './skill-details.js'
import {equippedSpell} from './common.js'
import {passiveDetails,spearValues} from './passive-details.js'
import {pageFor,bonuses} from './arcana.js'
import {items,buildFor,indexOf,refreshGear} from './equipment.js'
import {shadowRank,shadowCooldown} from './gao.js'

function previewUnit(hero,settings,withArcana){
  const arcana=withArcana?pageFor(hero,settings.arcana):null
  return baseUnit(hero,arcana)
}

function baseUnit(hero,arcana){
  return {hero,arcana,arcanaStats:arcana?bonuses(arcana):{},bag:[],ranks:[0,0,0],
    hp:hero.hp,max:hero.hp,mana:hero.mana,maxMana:hero.mana}
}

// Rebuild only from fields shared by the scoreboard and saved reports.
// Never inspect transient buffs, cooldown timers or a player's planned build.
export function reportUnit({hero,level,bag,arcana,common,ranks,inactiveRoam},base=false){
  // An empty page grants no bonuses but keeps the hero's level defenses.
  const u=baseUnit(hero,base?[]:arcana||[])
  u.level=level
  u.common=common
  if(!base)u.bag=inactiveRoam?bag.filter(i=>items[i].roam?.id!==inactiveRoam):bag.slice()
  if(ranks)u.ranks=ranks.slice()
  refreshGear(u)
  return u
}

export function reportSkills(record){
  const u=reportUnit(record)
  const {hero,ranks,common}=record
  const skills=hero.skills.map((_,i)=>({
    rank:ranks?.[i]??null,rows:skillRanks(u,i,0)
  }))
  if(hero.id===153)skills.push({rank:ranks?shadowRank(u):null,rows:skillRanks(u,3,0)})
  return {skills,passive:passiveDetails(u),spell:common?equippedSpell(u):null}
}

// Recompute at the selected hero level, even when the skill itself has
// not gained a rank since an earlier level.
export function levelUnit(hero,settings,level,count=0,common){
  const u=previewUnit(hero,settings,true)
  const order=skillOrder(hero,settings)
  u.level=level
  u.common=common
  u.skillOrder=order
  for(const i of order.slice(0,level))u.ranks[i]++
  if(count)u.bag=buildFor(hero,settings.builds,common).slice(0,count).map(indexOf)
  refreshGear(u)
  return u
}

export function levelSkills(hero,settings,level,count=0,common){
  return plannedSkills(levelUnit(hero,settings,level,count,common))
}

export function plannedSkills(u){
  const {hero,skillOrder:order}=u
  const skills=u.ranks.map((rank,i)=>({
    rank,unlock:order.indexOf(i)+1,cooldown:rank?skillCooldown(u,i,0):null,
    details:skillDetails(u,i,0)
  }))
  if(hero.id===153)skills.push({rank:shadowRank(u),unlock:1,cooldown:shadowCooldown(u),details:[]})
  return skills
}

export function rankInfo(hero,i,row){
  if(!row.rank){
    const first=rankLevel(i,1)
    if(i===2&&row.unlock>first)return 'Unlocks at Lv. '+first+' · Planned Lv. '+row.unlock
    return 'Unlocks at Lv. '+row.unlock
  }
  const cost=hero.cost[i]?' · '+rankCost(hero,i,row.rank)+' MP':''
  return `Rank ${row.rank} · ${+row.cooldown.toFixed(2)}s${cost}`
}

export function previewPassive(hero,settings,withArcana=true){
  const u=previewUnit(hero,settings,withArcana)
  return [1,8,15].map(level=>{
    u.level=level
    refreshGear(u)
    const row={level,detail:passiveDetails(u)}
    if(hero.id===538)row.spear=spearValues(u)
    return row
  })
}

export function previewRanks(hero,settings,withArcana=true){
  const u=previewUnit(hero,settings,withArcana)
  const rows=[[],[],[]]
  if(hero.id===153)rows.push([])
  for(const [step,i] of skillOrder(hero,settings).entries()){
    u.level=step+1
    u.ranks[i]++
    refreshGear(u)
    rows[i].push({level:u.level,rank:u.ranks[i],cooldown:skillCooldown(u,i,0),cost:skillCost(u,i),details:skillDetails(u,i,0)})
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
