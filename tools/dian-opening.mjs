// Compare the former attack lock with the APK recovery, holding the rest of
// the current simulation fixed. These are lineup rotations, not live matches.
import {matchSamples} from './match-samples.mjs'
import {wealth} from '../web/equipment.js'
import {tickRate} from '../web/match-clock.js'
import {dianWeiActions} from '../web/assets/dian-wei-actions.js'

function openings(legacy){
  const rows=[]
  for(const {game,offset} of matchSamples(true)){
    const hero=game.heroes.find(h=>h.hero.id===129)
    if(!hero)continue
    const row={offset}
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
    rows.push({...row,wealth120:wealth(hero)})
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
  if(process.argv.includes('--detail'))console.table(samples)
  rows.push({recoveryMs,...summarize(samples)})
}
console.table(rows)
