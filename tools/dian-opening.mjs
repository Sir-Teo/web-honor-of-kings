// Compare the former attack lock with the APK recovery, holding the rest of
// the current simulation fixed. These are lineup rotations, not live matches.
import {matchSamples} from './match-samples.mjs'
import {passiveGold} from '../web/economy.js'
import {wealth} from '../web/equipment.js'
import {tickRate} from '../web/match-clock.js'
import {dianWeiActions} from '../web/assets/dian-wei-actions.js'

const detailed=process.argv.includes('--detail')

// Count gold at the event that granted it. A hit may trigger another
// defeat, so subtract nested payouts before assigning a category.
function traceRewards(game,hero,row){
  const hurt=game.hurt.bind(game)
  Object.assign(row,{camps:0,combat:0,objectives:0,lane:0})
  let credited=0
  game.hurt=(u,v,...args)=>{
    const before=hero.gold,counted=credited
    const result=hurt(u,v,...args)
    const amount=hero.gold-before-(credited-counted)
    if(amount){
      credited+=amount
      const key=v.hero?'combat':v.kind==='minion'?'lane':game.camps.includes(v)?'camps':'objectives'
      row[key]+=amount
    }
    return result
  }
}

function openings(legacy){
  const rows=[]
  for(const {game,offset} of matchSamples(true)){
    const hero=game.heroes.find(h=>h.hero.id===129)
    if(!hero)continue
    const row={offset}
    const initial=wealth(hero)
    if(detailed)traceRewards(game,hero,row)
    const cast=game.cast.bind(game)
    game.cast=(u,i,...args)=>{
      const result=cast(u,i,...args)
      if(result&&u===hero&&i===1){
        row.outburst??=game.time
        if(legacy)u.busy=game.time+.65
      }
      return result
    }
    for(let tick=0;tick<120*tickRate;tick++){
      game.tick(1/tickRate)
      if(hero.attackAt>row.outburst)row.nextAttackDelay??=hero.attackAt-row.outburst
      if(hero.azure>game.time)row.azure??=game.time
      if(hero.level>=4)row.level4??=game.time
    }
    row.wealth120=wealth(hero)
    if(detailed){
      row.other=row.wealth120-initial-passiveGold(0,game.time)-row.camps-row.combat-row.lane-row.objectives
    }
    rows.push(row)
  }
  return rows
}

function summarize(rows){
  const result={lineups:rows.length}
  for(const key of ['outburst','nextAttackDelay','azure','level4','wealth120']){
    const times=rows.map(row=>row[key]).filter(Number.isFinite).sort((a,b)=>a-b)
    if(!times.length||times.length!==rows.length)throw Error('Missing '+key+' in opening samples')
    const n=times.length
    result[key]=+((times[(n-1)>>1]+times[n>>1])/2).toFixed(3)
  }
  return result
}

console.log('Dian Wei opening medians in seconds and total wealth at 120 s')
const rows=[]
for(const legacy of [true,false]){
  const samples=openings(legacy)
  const recoveryMs=legacy?650:dianWeiActions.outburst.recovery
  if(detailed)console.table(samples.map(row=>Object.fromEntries(
    Object.entries(row).map(([key,value])=>[key,+value.toFixed(3)]))))
  rows.push({recoveryMs,...summarize(samples)})
}
console.table(rows)
