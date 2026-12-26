import {gearProjection,resale} from './equipment.js'
import {criticalRate,criticalMultiplier,cappedRate} from './attack-limits.js'
import {buildMovePoints} from './movement.js'
import {skillDrain} from './weapons.js'

// Compare permanent equipment stats at this level. Leave temporary combat
// buffs and conditional skills in their own descriptions.
const stats=[
  ['Max HP',u=>u.max],
  ['Max mana',u=>u.maxMana],
  ['Attack',u=>u.atk],
  ['Magic attack',u=>u.magic],
  ['Armor',u=>u.bonus.armor],
  ['Magic defense',u=>u.bonus.resist],
  ['Move speed',buildMovePoints],
  ['Attack speed',u=>100*cappedRate(1+(u.baseSpeed+(u.bonus.speed||0))/100),'%'],
  ['Cooldown reduction',u=>100*(1-u.haste),'%'],
  ['Crit',criticalRate,'%'],
  ['Crit damage',u=>100*criticalMultiplier(u),'%'],
  ['Lifesteal',u=>100*u.drain,'%'],
  ['Physical skill lifesteal',u=>100*skillDrain(u),'%'],
  ['Magic lifesteal',u=>100*u.vamp,'%'],
  ['Armor pierce',u=>u.bonus.physicalPierce],
  ['Armor penetration',u=>u.bonus.pierce,'%'],
  ['Magic pierce',u=>u.bonus.magicPierce],
  ['Magic penetration',u=>u.bonus.penetration,'%']
]

// A replacement sells exactly one slot. An upgrade consumes the components
// allocated by the quote, including repeated copies and free exchanges.
export function gearChanges(player,i,deal,sale=-1){
  const bag=deal.keep.slice()
  let gold=player.gold-deal.cost
  if(sale>=0)gold+=resale(bag.splice(sale,1)[0])
  bag.splice(deal.swap?player.bag.indexOf(deal.used[0]):bag.length,0,i)
  // Dread suppresses equipped attack for two seconds. Use the same
  // permanent baseline on both sides even if the shop opens mid-fight.
  const before=player.dread?gearProjection(player,player.bag,player.gold):player
  const after=gearProjection(player,bag,gold)
  const rows=[]
  for(const [name,read,unit=''] of stats){
    const change=+((read(after)??0)-(read(before)??0)).toFixed(1)
    if(change)rows.push({name,change,unit})
  }
  const roaming=after.inactiveRoam?'Inactive · An ally has roaming priority':
    after.roam&&player.inactiveRoam?'Roaming activates':''
  return {rows,roaming}
}

export function changeSummary(player,i,deal,sale){
  const {rows,roaming}=gearChanges(player,i,deal,sale)
  const priority=roaming?`<strong class="gearPriority">${roaming}</strong>`:''
  if(!rows.length)return priority||'No change to basic stats'
  return priority+'<strong>Net stats</strong>'+rows.map(({name,change,unit})=>
    `<span class="${change>0?'gain':'loss'}">${name} <b>${change>0?'+':'−'}${Math.abs(change)}${unit}</b></span>`
  ).join('')
}
