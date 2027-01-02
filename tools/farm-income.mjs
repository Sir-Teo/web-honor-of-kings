// Count actual payouts when each target falls. Attribute nested damage
// independently so that a chain of defeats can't pay the same event twice.
import {matchSamples} from './match-samples.mjs'
import {tickRate} from '../web/match-clock.js'
import {wealth} from '../web/equipment.js'
import {passiveGold} from '../web/economy.js'
import {dist} from '../web/kits.js'
import {covered} from '../web/structures.js'
import {sideReward} from '../web/portal.js'
import {roamRange} from '../web/roaming.js'
import {laneShareRadius} from '../web/farming.js'

const opening=process.argv.includes('--opening')
const seconds=process.argv.includes('--two-minutes')?120:opening?150:600
const samples=[],waves=[],level4=[]
const escorts=process.argv.includes('--escort')?[]:null
const roles=process.argv.includes('--roles')
for(const {game:g,offset} of matchSamples(process.argv.includes('--all'))){
  const players=roles?g.heroes:g.heroes.filter(h=>h.hero.lane==='Farm Lane').sort((a,b)=>a.team-b.team)
  const pairs=escorts&&players.filter(h=>h.hero.lane==='Farm Lane').map(h=>{
    const support=g.heroes.find(u=>u.team===h.team&&u.hero.lane==='Roaming')
    const row={draft:offset,team:h.team,carry:h.hero.name,support:support.hero.name,
      seconds:0,together:0,combat:0,covered:0,lost:0,solo:0,deaths:0}
    escorts.push(row)
    return {h,support,row}
  })
  const rows=players.map(h=>({draft:offset,team:h.team,hero:h.hero.name,player:h===g.player,
    ...(roles?{lane:h.hero.lane}:{}),
    farm:0,otherLane:0,jungle:0,falcon:0,sprite:0,boss:0,tower:0,heroGold:0,teamfight:0,
    finishes:0,shared:0,dead:0,nearMiss:0,away:0,homeCamps:0,remoteGold:0,towerShots:0,uncovered:0}))
  // Follow the actual formation even if a straggler dies after the next
  // deployment. Keep the trace outside the simulation and its recordings.
  const tracked=new WeakMap()
  if(opening){
    const spawn=g.spawnWave.bind(g)
    let wave=0
    g.spawnWave=()=>{
      const first=g.units.length
      spawn()
      if(++wave>3)return
      for(const h of players){
        if(h.hero.lane!=='Farm Lane')continue
        const row={draft:offset,team:h.team,hero:h.hero.name,wave,spawned:0,finishes:0,shared:0,
          dead:0,nearMiss:0,away:0,gold:0,xp:0}
        waves.push(row)
        for(const m of g.units.slice(first))if(m.lane===2&&m.team!==h.team){
          tracked.set(m,row)
          row.spawned++
        }
      }
    }
  }
  // Count at launch, before the wave moves or the last covering unit dies.
  const defend=g.defend.bind(g)
  g.defend=tower=>{
    const before=g.shots.length
    defend(tower)
    if(tower.kind!=='tower')return
    for(let j=before;j<g.shots.length;j++){
      const shot=g.shots[j],index=players.indexOf(shot.v)
      if(shot.u!==tower||index<0)continue
      rows[index].towerShots++
      if(!covered(g,tower))rows[index].uncovered++
    }
  }
  const hurt=g.hurt.bind(g)
  let parent
  g.hurt=(u,v,...args)=>{
    if(!v.hp)return hurt(u,v,...args)
    const outer=parent
    const before=players.map(h=>h.gold)
    const trace=opening&&tracked.get(v)
    // XP is credited in hurt and converted to levels later in the tick.
    // Propagate nested rewards through any intermediate damage callbacks.
    const xp=trace||outer?.xp?players.map(h=>h.xp):null
    const life=v.life
    parent={gold:Array(players.length).fill(0),xp:xp&&Array(players.length).fill(0)}
    const result=hurt(u,v,...args)
    const nested=parent
    parent=outer
    for(const [i,h] of players.entries()){
      const gross=h.gold-before[i]
      if(outer)outer.gold[i]+=gross
      if(outer?.xp)outer.xp[i]+=h.xp-xp[i]
      const gold=gross-nested.gold[i],r=rows[i]
      if(v.kind==='minion'&&v.lane===2&&v.team!==h.team&&!v.hp&&v.life!==life){
        const outcome=gold>0?(h===u?'finishes':'shared'):!h.hp?'dead':
          dist(h,v)<laneShareRadius+3?'nearMiss':'away'
        r[outcome]++
        if(pairs&&g.time>=240&&h.hero.lane==='Farm Lane'&&gold<=0){
          const pair=pairs.find(p=>p.h===h)
          pair.row.lost++
          if(u===pair.support)pair.row.solo++
        }
        if(trace&&h.hero.lane==='Farm Lane'){
          trace[outcome]++
          trace.gold+=gold
          trace.xp+=h.xp-xp[i]-nested.xp[i]
        }
      }
      if(h===u&&!v.hp&&v.side===h.team&&v.sector&&!v.boss&&v.buff===(h.team?'spiketail':'firebeak'))r.homeCamps++
      if(gold>0){
        // A subset of the lane columns, not an additional income source.
        if(v.kind==='minion'&&u.vanguard&&(!h.hp||dist(h,v)>laneShareRadius))r.remoteGold+=gold
        const key=v.kind==='minion'?(v.lane===2?'farm':'otherLane'):v===g.falcon?'falcon':v===g.sprite?'sprite':
          v.boss?'boss':v.buff?'jungle':v.hero?'heroGold':'tower'
        r[key]+=gold
      }
    }
    return result
  }
  const waiting=opening?new Set(players.filter(h=>h.hero.lane==='Farm Lane')):null
  for(let i=0;i<seconds*tickRate&&g.winner===null;i++){
    g.tick(1/tickRate)
    if(pairs&&g.time>=240&&(i+1)%tickRate===0)for(const {h,support,row} of pairs){
      if(!h.hp)continue
      const nearby=support.hp>0&&dist(h,support)<=roamRange
      row.seconds++
      if(nearby)row.together++
      if(h.heroCombat>g.time-3){
        row.combat++
        if(nearby)row.covered++
      }
    }
    if(waiting?.size)for(const h of waiting)if(h.level>=4){
      level4.push(g.time)
      waiting.delete(h)
    }
  }
  if(pairs)for(const {support,row} of pairs)row.deaths=support.deaths
  for(const [i,h] of players.entries()){
    const r=rows[i]
    r.seconds=Math.floor(g.time+1e-8)
    r.level=h.level
    r.deaths=h.deaths
    r.total=wealth(h)
    // Teamfight contributions settle after the action has ended, separately
    // from the kill/assist coins counted by the hit callback.
    for(const e of g.combatLog)if(e.team===h.team&&e.teamAwards)
      for(const a of e.teamAwards)if(a.id===h.hero.id)r.teamfight+=a.gold
    r.other=r.total-300-passiveGold(0,g.time)-r.farm-r.otherLane-r.jungle-r.falcon-r.sprite-r.boss-r.tower-r.heroGold-r.teamfight
    if(roles)Object.assign(r,{kills:h.kills,assists:h.assists})
    samples.push(r)
  }
}
if(process.argv.includes('--details'))console.table(samples)
const active=samples.filter(r=>r.seconds===seconds)
function means(rows,keys){
  return Object.fromEntries(keys.map(k=>[k,+(rows.reduce((n,r)=>n+r[k],0)/rows.length).toFixed(1)]))
}
function breakdown(label,rows){
  rows.sort((a,b)=>a.total-b.total)
  const n=rows.length,median=(rows[(n-1)>>1].total+rows[n>>1].total)/2
  for(const r of rows)r.minions=r.farm+r.otherLane
  const columns=['minions','remoteGold','jungle','falcon','sprite','boss','tower','heroGold','teamfight','other']
  columns.push(...(roles?['kills','deaths','assists']:['finishes','shared','dead','nearMiss','away','deaths']))
  return {...label,n,median,...means(rows,columns)}
}
if(roles){
  console.table([...new Set(active.map(r=>r.lane))].map(lane=>
    breakdown({lane},active.filter(r=>r.lane===lane))))
}else if(active.length)console.table([means(active,Object.keys(samples[0]).slice(4))])
console.log(active.length,'of',samples.length,roles?'heroes':'Farm Lane heroes','reached',seconds/60,'minutes')

if(process.argv.includes('--heroes')){
  const heroes=[...new Set(active.map(r=>r.hero))].sort()
  console.table(heroes.map(hero=>breakdown({hero},active.filter(r=>r.hero===hero))))
}
if(escorts&&seconds>240){
  const complete=new Set(active.map(r=>r.draft)),pairs=escorts.filter(r=>complete.has(r.draft))
  if(process.argv.includes('--details'))console.table(pairs)
  const count=field=>pairs.reduce((sum,pair)=>sum+pair[field],0)
  const percent=(n,d)=>count(d)?+(100*count(n)/count(d)).toFixed(1):null
  console.table([{pairs:pairs.length,nearbyPercent:percent('together','seconds'),
    combatPercent:percent('covered','combat'),missed:count('lost'),
    supportFinishesMissed:count('solo'),supportDeaths:count('deaths')}])
}
const carries=active.filter(r=>!roles||r.lane==='Farm Lane')
if(carries.length){
  const paid=carries.filter(r=>r.falcon>0),{teamGold}=sideReward({buff:'falcon'},0)
  const total=key=>carries.reduce((sum,row)=>sum+row[key],0)
  const collected=total('finishes')+total('shared')
  const missed=total('dead')+total('away')+total('nearMiss')
  console.table([{marksmen:carries.length,level4OrAbove:carries.filter(r=>r.level>=4).length,
    teamOnly:paid.filter(r=>r.falcon===teamGold).length,
    personal:paid.filter(r=>r.falcon>teamGold).length,
    collected,missed,paidPercent:collected+missed?+(100*collected/(collected+missed)).toFixed(1):null,
    lastHits:total('finishes'),deaths:total('deaths'),towerShots:total('towerShots'),uncovered:total('uncovered')}])
}

if(opening&&waves.length){
  for(const r of waves)r.xp=+r.xp.toFixed(6)
  if(process.argv.includes('--details'))console.table(waves)
  console.log('Farm Lane opening by deployment, with mean payouts per marksman')
  console.table([1,2,3,'All'].map(wave=>{
    const rows=waves.filter(r=>wave==='All'||r.wave===wave)
    const total=key=>rows.reduce((sum,r)=>sum+r[key],0)
    const lastHits=total('finishes'),shared=total('shared'),dead=total('dead')
    const nearMiss=total('nearMiss'),away=total('away'),missed=dead+nearMiss+away
    const pending=total('spawned')-lastHits-shared-missed
    const n=new Set(rows.map(r=>r.draft+'/'+r.team)).size
    return {wave,n,lastHits,shared,dead,nearMiss,away,missed,pending,
      gold:+(total('gold')/n).toFixed(1),xp:+(total('xp')/n).toFixed(1)}
  }))
  level4.sort((a,b)=>a-b)
  const n=level4.length,median=n?(level4[(n-1)>>1]+level4[n>>1])/2:null
  console.table([{marksmen:waves.filter(r=>r.wave===1).length,reached4:n,medianSeconds:median?.toFixed(2)}])
}
