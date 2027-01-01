import {combatTables} from './assets/combat-tables.js'
import {bossRules} from './assets/match-progression.js'
import {phaseOf} from './river-clock.js'
import {baseReward} from './unit-growth.js'
import {catchUpPercent,withCatchUp} from './experience.js'
import {maxLevel} from './skill-order.js'

// Practice can pin a phase before its normal arrival or after its exit.
// Resolve stats and rewards against the same actor and playable interval.
export function bossStage(buff,dark,time){
  const stage=phaseOf({buff,dark})
  const row=combatTables.river[buff][dark&&buff!=='storm'?1:0]
  const first=stage.start+stage.entrance
  const at=Math.max(first,Math.min(time??first,stage.until==null?Infinity:stage.until-1))
  return {row,at}
}

// Read the growth step at defeat, independent of the spawn's HP roll.
// The finisher gets the team grant once plus the target-3 bonus.
export function bossRewards(buff,dark,time){
  const {row,at}=bossStage(buff,dark,time)
  const team=baseReward(row,at)
  const last={
    gold:team.gold+Math.floor(team.gold*bossRules.lastGold/10000),
    xp:team.xp+Math.round(team.xp*bossRules.lastXP/10000)
  }
  return {team,last}
}

export function bossQuote(g,buff,dark,time){
  const {team,last}=bossRewards(buff,dark,time)
  const bonus=catchUpPercent(g,g.player)
  function amount({gold,xp}){
    const gain=Math.round(withCatchUp(xp,bonus)*10)/10
    return gold+'g'+(g.player.level<maxLevel?' · '+gain+' XP':'')
  }
  return {team:amount(team),last:amount(last)}
}
