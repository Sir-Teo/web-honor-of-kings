// Compare the first three waves across lineups with the same fixed-step clock.
// Count actual payouts separately from a hero's own finishing blows.
import {tickRate} from '../web/match-clock.js'
import {matchSamples} from './match-samples.mjs'
import {wealth,items} from '../web/equipment.js'
import {covered} from '../web/structures.js'
import {shotLabel} from '../web/recap.js'
import {laneShareRadius} from '../web/farming.js'
import {dist} from '../web/kits.js'

// Optional milestones use inventory changes. Wealth includes unspent gold,
// so crossing a price threshold alone cannot prove a purchase.
const purchases=process.argv.includes('--purchases')
const lanes=['Clash Lane','Mid Lane','Farm Lane']
const rows=[]
const deaths=process.argv.includes('--deaths')?[]:null
const misses=process.argv.includes('--misses')?[]:null
const exposure=lanes.map(()=>({shots:0,unsupported:0}))
for(const {offset,game} of matchSamples(process.argv.includes('--all'))){
  const results=new Map(game.heroes.filter(u=>lanes.includes(u.hero.lane)).map(u=>[u,{
    draft:offset,team:u.team,lane:u.hero.lane,hero:u.hero.name,spawned:0,paid:0,last:0,gold:0,xp:0,missXP:0,deadXP:0,outsideXP:0
  }]))
  // Count projectiles as they leave the tower. Cover and aggro can change
  // before impact, and a hero can leave the radius with a shot in flight.
  const defend=game.defend.bind(game)
  game.defend=d=>{
    const count=game.shots.length
    defend(d)
    if(d.kind!=='tower'||game.shots.length===count)return
    const shot=game.shots.at(-1)
    if(shot.u===d&&shot.v.hero){
      const lane=exposure[d.lane]
      lane.shots++
      if(!covered(game,d))lane.unsupported++
    }
  }
  const opening=new Map()
  const spawn=game.spawnWave.bind(game)
  let waves=0
  game.spawnWave=()=>{
    const index=game.units.length
    spawn()
    if(++waves<=3)for(const m of game.units.slice(index)){
      if(m.kind!=='minion')continue
      const laner=game.heroes.find(h=>h.team!==m.team&&h.hero.lane===lanes[m.lane])
      results.get(laner).spawned++
      opening.set(m,{laner,wave:waves})
    }
  }
  const hurt=game.hurt.bind(game)
  const recorded=new Map()
  game.hurt=(u,v,...args)=>{
    if(deaths&&results.has(v)&&v.hp){
      const before=v.deaths
      const result=hurt(u,v,...args)
      // A hit can trigger another hit. Keep the innermost lethal cause
      // and exclude revives that did not actually increase the death count.
      if(v.deaths>before&&recorded.get(v)!==v.deaths){
        recorded.set(v,v.deaths)
        const tower=game.defenses.find(d=>d.hp&&d.team===v.team&&d.lane===v.lane&&d.tier===3)
        deaths.push({draft:offset,seconds:+game.time.toFixed(2),team:v.team,lane:v.hero.lane,
          hero:v.hero.name,level:v.level,source:u.hero?.name??u.kind,
          cause:shotLabel(args[6])??args[4]??'Basic attack',
          x:+v.x.toFixed(1),y:+v.y.toFixed(1),toOuter:tower?+dist(v,tower).toFixed(1):null})
      }
      return result
    }
    // Only one Falcon per match. Attach the payout to the winning
    // team's marksman, including a zero when outside the share radius.
    if(v===game.falcon&&v.hp&&u.hero){
      const carry=game.heroes.find(h=>h.team===u.team&&h.hero.lane==='Farm Lane')
      const prior=carry.xp
      const result=hurt(u,v,...args)
      if(!v.hp){
        const row=results.get(carry)
        row.falconAt=+game.time.toFixed(1)
        row.falconXP=+(carry.xp-prior).toFixed(1)
      }
      return result
    }
    if(!opening.has(v))return hurt(u,v,...args)
    const {laner,wave}=opening.get(v)
    const before=laner.gold,priorXP=laner.xp
    const result=hurt(u,v,...args)
    if(v.hp===0&&opening.delete(v)){
      const row=results.get(laner)
      if(laner.gold>before)row.paid++
      if(laner===u)row.last++
      row.gold+=laner.gold-before
      const earned=laner.xp-priorXP
      row.xp+=earned
      // Only count fully missed minions. Never classify XP shared with
      // another laner as lost, or include later passive income.
      if(!earned){
        row.missXP+=v.reward.xp
        if(misses){
          // Signed projection on the river normal. A positive gap puts
          // the hero farther into enemy territory than the lost minion.
          const lead=(laner.x-v.x-laner.y+v.y)*(laner.team?-1:1)/Math.SQRT2
          const home=Math.max(laner.returnedAt??0,laner.landedAt??0,laner.spawnedAt??0)
          misses.push({draft:offset,seconds:+game.time.toFixed(2),team:laner.team,
            lane:row.lane,hero:row.hero,wave,unit:v.skin,xp:v.reward.xp,killer:u.hero?.name??u.kind,
            state:!laner.hp?'dead':laner.recall?'recall':laner.retreat?'retreat':
              laner.regroupUntil>game.time?'regroup':laner.midTrip?'rotation':
              laner.heroCombat>game.time-3?'combat':'other',
            hpPercent:Math.round(laner.hp*100/laner.max),distance:+dist(laner,v).toFixed(1),
            lead:+lead.toFixed(1),sinceBase:home?+(game.time-home).toFixed(1):null})
        }
        if(!laner.hp)row.deadXP+=v.reward.xp
        else if(dist(laner,v)>laneShareRadius)row.outsideXP+=v.reward.xp
      }
    }
    return result
  }
  for(let i=1;i<=tickRate*180&&game.winner===null;i++){
    game.tick(1/tickRate)
    for(const [u,row] of results){
      if(u.level>=2)row.level2??=+game.time.toFixed(1)
      if(u.level>=4)row.level4??=+game.time.toFixed(1)
      if(i===tickRate*120)row.at120=wealth(u)
      if(purchases){
        if(u.returnedAt)row.firstRecall??=+u.returnedAt.toFixed(2)
        if(row.combine==null){
          const i=u.bag.find(i=>items[i].recipe.length)
          if(i!=null){
            row.combine=+game.time.toFixed(2)
            row.item=items[i].name
          }
        }
        if(u.boots&&u.boots!==1411)row.boots??=+game.time.toFixed(2)
      }
    }
  }
  for(const [u,row] of results)rows.push({...row,xp:+row.xp.toFixed(1),deaths:u.deaths})
}
console.table(rows)
if(misses){
  if(misses.reduce((sum,m)=>sum+m.xp,0)!==rows.reduce((sum,r)=>sum+r.missXP,0))
    throw Error('Missing lane XP events')
  console.table(misses)
}
if(deaths){
  if(deaths.length!==rows.reduce((n,r)=>n+r.deaths,0))throw Error('Missing lane death events')
  console.table(deaths)
}
for(const lane of [...lanes,'All']){
  const group=rows.filter(r=>lane==='All'||r.lane===lane)
  const medianOf=key=>{
    const times=group.map(r=>r[key]).filter(Number.isFinite).sort((a,b)=>a-b)
    return times.length?(times[(times.length-1)>>1]+times[times.length>>1])/2:null
  }
  const median=medianOf('level4')
  if(purchases){
    for(const key of ['combine','boots','firstRecall']){
      console.log(lane,key,group.filter(r=>r[key]!=null).length,'of',group.length,
        'by 3:00, median seconds',medianOf(key)?.toFixed(2)??'—')
    }
  }
  const total=key=>group.reduce((n,r)=>n+r[key],0)
  const fire=lane==='All'?exposure:[exposure[lanes.indexOf(lane)]]
  const count=key=>fire.reduce((n,r)=>n+r[key],0)
  console.log(lane,group.length,'laners',total('paid'),'paid of',total('spawned'),total('last'),'last hits',
    +total('xp').toFixed(1),'XP collected',total('missXP'),'base XP missed',total('deadXP'),'while dead',total('outsideXP'),'alive out of range',
    total('gold'),'opening gold',Math.round(total('at120')/group.length),'mean wealth at 2:00',
    group.filter(r=>r.level2<55).length,'level 2 before 0:55',total('deaths'),'deaths by 3:00',
    median?.toFixed(2)??'—','median seconds to level 4',
    count('unsupported'),'of',count('shots'),'tower shots at heroes without minion cover')
}
const claims=rows.filter(r=>r.falconAt!=null)
console.log('Farm laners earning Falcon XP by 3:00',claims.filter(r=>r.falconXP>0).length,'of',claims.length,'allied clears')
