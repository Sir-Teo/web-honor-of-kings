// Sample all 60 slots. Never carry an early finish forward as a 10:00 sample.
import {matchSamples} from './match-samples.mjs'
import {tickRate} from '../web/match-clock.js'
import {wealth} from '../web/equipment.js'

const minute=60*tickRate
const samples=[]
for(const {game,offset} of matchSamples(process.argv.includes('--all'))){
  const rows=game.heroes.map(u=>({draft:offset,team:u.team,hero:u.hero.name,lane:u.hero.lane}))
  for(let i=1;i<=10*minute&&game.winner===null;i++){
    game.tick(1/tickRate)
    for(const [j,u] of game.heroes.entries()){
      const row=rows[j]
      if(u.level>=4)row.level4??=+game.time.toFixed(1)
      if(i===2*minute||i===4*minute||i===10*minute){
        row['levelAt'+i/minute]=u.level
        row['goldAt'+i/minute]=wealth(u)
      }
    }
  }
  samples.push(...rows)
}
if(process.argv.includes('--details'))console.table(samples)
function median(values){
  if(!values.length)return '—'
  values.sort((a,b)=>a-b)
  return +((values[(values.length-1)>>1]+values[values.length>>1])/2).toFixed(2)
}
const lanes=[...new Set(samples.map(r=>r.lane))]
console.table([...lanes,'All'].map(lane=>{
  const rows=samples.filter(r=>lane==='All'||r.lane===lane)
  const reached=rows.filter(r=>r.level4!=null)
  const stats={lane,slots:rows.length,reached4:reached.length,level4Seconds:median(reached.map(r=>r.level4))}
  for(const minute of [2,4,10]){
    const active=rows.filter(r=>r['levelAt'+minute]!=null)
    stats['slotsAt'+minute]=active.length
    stats['levelAt'+minute]=median(active.map(r=>r['levelAt'+minute]))
    stats['goldAt'+minute]=median(active.map(r=>r['goldAt'+minute]))
  }
  return stats
}))
