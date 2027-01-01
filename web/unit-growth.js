import {combatTables} from './assets/combat-tables.js'
import {matchSecond} from './match-clock.js'

const {growth}=combatTables

// Use the first row before opening and the final row after growth stops.
function scales(unit,time){
  const rows=growth[unit.group],at=matchSecond(time)*1000
  let lo=0,hi=rows.length
  while(lo+1<hi){
    const mid=(lo+hi)>>1
    if(rows[mid][0]<=at)lo=mid
    else hi=mid
  }
  return rows[lo]
}

export function statsAt(unit,time){
  const [,hp,attack,armor,resist,haste]=scales(unit,time)
  return {hp:Math.round(unit.hp*hp/10000),attack:Math.round(unit.attack*attack/10000),
    range:unit.reach/1000,rate:1+haste/10000,armor:Math.round(unit.armor*armor/10000),
    resist:Math.round(unit.resist*resist/10000)}
}

export function baseReward(unit,time){
  const [,,,,,,experience,gold]=scales(unit,time)
  return {gold:Math.floor(unit.gold*gold/10000),xp:Math.round(unit.xp*experience/10000)}
}
