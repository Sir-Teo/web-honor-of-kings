// Never carry an early finish forward to a later checkpoint.
import {matchSamples} from './match-samples.mjs'
import {tickRate} from '../web/match-clock.js'
import {wealth,teamPickups,roamCap} from '../web/equipment.js'

const minute=60*tickRate
const checkpoints=process.argv.includes('--opening')?[2,4]:[2,4,10]
const includeRoaming=process.argv.includes('--roaming')
const samples=[],roaming=[]
for(const {game,offset} of matchSamples(process.argv.includes('--all'))){
  const rows=game.heroes.map(u=>({draft:offset,team:u.team,hero:u.hero.name,lane:u.hero.lane}))
  for(let i=1;i<=checkpoints.at(-1)*minute&&game.winner===null;i++){
    game.tick(1/tickRate)
    if(includeRoaming&&i%(2*minute)===0)for(const [team,side] of game.roaming.entries()){
      const holder=game.heroes.find(u=>u.team===team&&u.roam)
      const collected=teamPickups(side),tier=holder?.roam.tier??0
      roaming.push({draft:offset,team,minute:i/minute,tier,collected,remainingDrops:side.drops.length,
        wealth:holder?wealth(holder):null})
    }
    for(const [j,u] of game.heroes.entries()){
      const row=rows[j]
      if(u.level>=4&&row.level4==null)row.level4=+game.time.toFixed(1)
      if(u.ranks[2]&&row.ultimate==null)row.ultimate=+game.time.toFixed(1)
      if(i%minute===0&&checkpoints.includes(i/minute)){
        row['levelAt'+i/minute]=u.level
        row['goldAt'+i/minute]=wealth(u)
        row['deathsAt'+i/minute]=u.deaths
      }
      // Sample both teams once a second, independent of AI orders.
      // A trip can come from a ping, a river fight or an automatic rotation.
      if(u.hero.lane==='Mid Lane'&&i<=4*minute&&i%tickRate===0){
        if(u.hp&&Math.abs(u.x+u.y-100)>22)row.away=(row.away||0)+1
        if(i===4*minute)Object.assign(row,{away:row.away||0,kills:u.kills,deaths:u.deaths,assists:u.assists})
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
if(includeRoaming){
  if(process.argv.includes('--details'))console.table(roaming)
  console.log('Roaming gold per team')
  console.table([...new Set(roaming.map(r=>r.minute))].map(minute=>{
    const active=roaming.filter(r=>r.minute===minute)
    const holders=active.filter(r=>r.wealth!=null)
    return {minute,teams:active.length,holders:holders.length,
      tier3:holders.filter(r=>r.tier===3).length,
      medianPickupGold:median(active.map(r=>r.collected)),
      atFinalCap:active.filter(r=>r.collected===roamCap(3)).length,
      medianDropsLeft:median(active.map(r=>r.remainingDrops)),
      medianHolderGold:median(holders.map(r=>r.wealth))}
  }))
}
const lanes=[...new Set(samples.map(r=>r.lane))]
function progression(label,rows){
  const reached=rows.filter(r=>r.level4!=null)
  const learned=rows.filter(r=>r.ultimate!=null)
  const stats={...label,slots:rows.length,reached4:reached.length,level4Seconds:median(reached.map(r=>r.level4)),
    learned:learned.length,ultimateSeconds:median(learned.map(r=>r.ultimate))}
  for(const minute of checkpoints){
    const active=rows.filter(r=>r['levelAt'+minute]!=null)
    stats['slotsAt'+minute]=active.length
    stats['levelAt'+minute]=median(active.map(r=>r['levelAt'+minute]))
    stats['goldAt'+minute]=median(active.map(r=>r['goldAt'+minute]))
  }
  return stats
}
console.table([...lanes,'All'].map(lane=>progression({lane},samples.filter(r=>lane==='All'||r.lane===lane))))
if(process.argv.includes('--heroes')){
  console.table(lanes.flatMap(lane=>{
    const rows=samples.filter(r=>r.lane===lane)
    const heroes=[...new Set(rows.map(r=>r.hero))].sort()
    return heroes.map(hero=>progression({lane,hero},rows.filter(r=>r.hero===hero)))
  }))
}
console.log('Deaths by interval in drafts that reached the end of each interval')
console.table(checkpoints.map((end,i)=>{
  const start=checkpoints[i-1]||0
  const active=samples.filter(row=>row['deathsAt'+end]!=null)
  const count=rows=>rows.reduce((sum,row)=>sum+row['deathsAt'+end]-(start?row['deathsAt'+start]:0),0)
  return {start,end,drafts:active.length/10,total:count(active),
    ...Object.fromEntries(lanes.map(lane=>[lane,count(active.filter(row=>row.lane===lane))]))}
}))
const mids=samples.filter(r=>r.lane==='Mid Lane'&&r.goldAt4!=null)
if(mids.length){
  const mean=key=>+(mids.reduce((sum,r)=>sum+r[key],0)/mids.length).toFixed(2)
  console.log('Mid Lane through 4:00')
  console.table([{slots:mids.length,leftMid:mids.filter(r=>r.away).length,
    meanSecondsAway:mean('away'),meanKills:mean('kills'),meanDeaths:mean('deaths'),meanAssists:mean('assists')}])
}
