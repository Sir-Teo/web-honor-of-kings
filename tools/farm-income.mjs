// Count actual payouts when each target falls. Attribute nested damage
// independently so that a chain of defeats can't pay the same event twice.
import {matchSamples} from './match-samples.mjs'
import {tickRate} from '../web/match-clock.js'
import {wealth} from '../web/equipment.js'
import {passiveGold} from '../web/economy.js'
import {dist} from '../web/kits.js'
import {laneShareRadius} from '../web/farming.js'

const samples=[]
for(const {game:g,offset} of matchSamples(process.argv.includes('--all'))){
  const players=g.heroes.filter(h=>h.hero.lane==='Farm Lane').sort((a,b)=>a.team-b.team)
  const rows=players.map(h=>({draft:offset,team:h.team,hero:h.hero.name,player:h===g.player,
    farm:0,otherLane:0,jungle:0,falcon:0,boss:0,tower:0,heroGold:0,
    finishes:0,shared:0,dead:0,nearMiss:0,away:0,homeCamps:0}))
  const hurt=g.hurt.bind(g)
  let parent
  g.hurt=(u,v,...args)=>{
    if(!v.hp)return hurt(u,v,...args)
    const outer=parent
    const before=players.map(h=>h.gold)
    const life=v.life
    parent=[0,0]
    const result=hurt(u,v,...args)
    const nested=parent
    parent=outer
    for(const h of players){
      const i=h.team,gross=h.gold-before[i]
      if(outer)outer[i]+=gross
      const gold=gross-nested[i],r=rows[i]
      if(v.kind==='minion'&&v.lane===2&&v.team!==i&&!v.hp&&v.life!==life){
        if(gold>0)r[h===u?'finishes':'shared']++
        else if(!h.hp)r.dead++
        else if(dist(h,v)<laneShareRadius+3)r.nearMiss++
        else r.away++
      }
      if(h===u&&!v.hp&&v.side===i&&v.sector&&!v.boss&&v.buff===(i?'spiketail':'firebeak'))r.homeCamps++
      if(gold>0){
        const key=v.kind==='minion'?(v.lane===2?'farm':'otherLane'):v===g.falcon?'falcon':
          v.boss?'boss':v.buff?'jungle':v.hero?'heroGold':'tower'
        r[key]+=gold
      }
    }
    return result
  }
  for(let i=0;i<600*tickRate&&g.winner===null;i++)g.tick(1/tickRate)
  for(const h of players){
    const r=rows[h.team]
    r.seconds=Math.floor(g.time+1e-8)
    r.deaths=h.deaths
    r.total=wealth(h)
    r.other=r.total-300-passiveGold(0,g.time)-r.farm-r.otherLane-r.jungle-r.falcon-r.boss-r.tower-r.heroGold
    samples.push(r)
  }
}
if(process.argv.includes('--details'))console.table(samples)
const active=samples.filter(r=>r.seconds===600)
const keys=Object.keys(samples[0]).slice(4)
const totals=Object.fromEntries(keys.map(k=>[k,active.reduce((n,r)=>n+r[k],0)]))
if(active.length)console.table([Object.fromEntries(keys.map(k=>[k,+(totals[k]/active.length).toFixed(1)]))])
console.log(active.length,'of',samples.length,'Farm Lane heroes reached ten minutes')
