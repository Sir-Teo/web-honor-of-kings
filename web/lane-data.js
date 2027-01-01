import {riverActions} from './assets/river-actions.js'
import {combatTables} from './assets/combat-tables.js'
import {baseReward} from './unit-growth.js'
import {matchSecond} from './match-clock.js'

const {first,period,counts,stages,dragons}=combatTables
const tempestUnit={...dragons.tempest.unit,reach:dragons.tempest.unit.reach+riverActions.vanguard.reach}
export const towerDisruption=riverActions.vanguard.disrupt/1000
export const tempestImmunity=riverActions.vanguard.immunity/1000
export const firstWave=first/1000,waveInterval=period/1000
export const ballistaWave=firstWave+counts[0]*waveInterval
export const cannonWave=ballistaWave+counts[1]*waveInterval
export const openingSpeeds=stages.opening.map(rows=>rows[0].speed/1000)
export const breachSpeeds=stages.breach.map(rows=>rows[0].speed/1000)
// The single flying summon is separate from the replacement waves.
export const shadowMarchSpeed=5
export const vanguardSpeed=dragons.vanguard.unit.speed/1000
export const vanguardWaves=dragons.vanguard.count,tempestWaves=dragons.tempest.count

// A breached lane always uses its own three rows. In particular, a Mid
// warrior behind a super minion uses a different template from the opener.
export function laneFormation(lane,time,breach=false){
  const t=matchSecond(time)
  const phase=breach?'breach':t>=cannonWave?'cannon':t>=ballistaWave?'ballista':'opening'
  return stages[phase][lane]
}

export function laneUnit(type,lane=2,time,breach=false){
  if(type==='tempest')return tempestUnit
  if(type==='vanguard')return dragons.vanguard.unit
  if(type==='super')return stages.breach[lane][0]
  if(type==='ballista'||type==='cannon')return stages[type][lane][2]
  const rows=laneFormation(lane,time,breach)
  return rows.find(row=>row.type===type)??rows[breach?2:1]
}

export function rewardAt(unit,time){
  const reward=baseReward(unit,time)
  if(stages.opening[0].includes(unit)&&unit.type==='wizard')reward.bonus='xp'
  if(stages.opening[2].includes(unit)&&unit.type==='wizard')reward.bonus='gold'
  return reward
}
