import {sampleEconomy} from '../web/economy.js'
import {maxLevel,xpNeeded} from '../web/skill-order.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {combatReport} from '../web/announcements.js'
import {Match} from '../web/game.js'
import {assigned,positions} from '../web/lanes.js'
import {heroes,draftPool,swapBotLanes,replaceBot,matchTeams} from '../web/heroes.js'
import {wealth,mvp} from '../web/match-ui.js'
import {draftFromReport,snapshot,restoreReport,recordMatch,recent,limit,sessionOnly} from '../web/history.js'
import {items,indexOf,purchase,sell,spentSanctuary} from '../web/equipment.js'

function match(){
  const g=new Match(heroes[0])
  const p=g.player
  g.buy(p,1)
  g.time=290
  g.hurt(p,g.heroes[5],1e6)
  for(const d of g.defenses.filter(d=>d.team===1&&d.lane===1).reverse())g.hurt(p,d,1e6)
  g.hurt(p,g.bases[1],1e6)
  return g
}

test('saved reports survive serialization without keeping live battle state or relying on current prices',()=>{
  const g=match(),original=wealth(g.player)
  const data=JSON.parse(JSON.stringify(snapshot(g,100)))
  assert.deepEqual(data.heroes[0].bag,[items[1].id])
  const saved=restoreReport(data)
  g.player.bag.length=0
  assert.deepEqual(saved.player.bag,[1])
  assert.equal(saved.heroes.length,10)
  assert.equal(saved.finished,100)
  assert.equal(saved.winner,0)
  assert.equal(saved.player,mvp(saved.heroes.slice(0,5)))
  assert.equal(saved.combatLog[0].killer,g.player.hero)
  assert.deepEqual(saved.objectives.map(o=>o.name),g.objectives.map(o=>o.name))
  assert.deepEqual(saved.towers,[3,0])
  assert.equal(saved.player.structureDamage,g.player.structureDamage)
  saved.player.bag=[]
  assert.equal(wealth(saved.player),original)
})
test('stored labels cannot inject markup and missing heroes invalidate only their own report',()=>{
  const data=snapshot(match())
  data.combatLog[0].title='<img src=x>'
  assert.equal(restoreReport(data).combatLog[0].title,'&lt;img src=x&gt;')
  data.heroes[0].hero=-1
  assert.throws(()=>restoreReport(data))
})
test('only completed games count once, newest first with a bounded history',()=>{
  let store='[null]'
  globalThis.localStorage={getItem:()=>store,setItem:(k,value)=>{store=value}}
  recordMatch(new Match(heroes[1]))
  assert.deepEqual(recent(),[])
  for(let i=1;i<=limit+2;i++){
    const g=match()
    g.time=i
    recordMatch(g);recordMatch(g)
  }
  assert.deepEqual(recent().map(r=>r.time),Array.from({length:limit},(_,i)=>limit+2-i))
  globalThis.localStorage.setItem=()=>{throw Error('quota')}
  const g=match()
  recordMatch(g)
  assert.equal(recent()[0].time,g.time)
  assert.ok(sessionOnly())
  delete globalThis.localStorage
})

test('a failed read never replaces saved history, and recovery counts each pending finish once',async()=>{
  const history=await import('../web/history.js?recover')
  const id=heroes[0].id,other=heroes[1].id
  const original=JSON.stringify([{...snapshot(match(),100),totals:{[id]:400,[other]:50}}])
  let store=original,readable=false,writable=true
  globalThis.localStorage={
    getItem(){if(!readable)throw Error('unavailable');return store},
    setItem(_,value){if(!writable)throw Error('quota');store=value}
  }
  try{
    const win=match()
    history.recordMatch(win)
    assert.equal(store,original)
    assert.ok(history.sessionOnly())
    assert.equal(history.recent()[0].proficiency,20)
    readable=true
    assert.deepEqual(history.recent().map(r=>r.proficiency),[420,400])
    writable=false
    const loss=new Match(heroes[1])
    loss.winner=1
    history.recordMatch(loss)
    assert.equal(loss.proficiency,60)
    assert.equal(store,original)
    assert.ok(history.sessionOnly())
    writable=true
    history.recordMatch(match())
    assert.equal(history.sessionOnly(),false)
    const reloaded=await import('../web/history.js?reloaded')
    assert.deepEqual(reloaded.recent().map(r=>r.proficiency),[440,60,420,400])
    assert.deepEqual(reloaded.heroTotals(),{[id]:440,[other]:60})
  }finally{delete globalThis.localStorage}
})

test('unreadable reports cannot displace valid games when the history fills',async()=>{
  const history=await import('../web/history.js?damaged-limit')
  const first=snapshot(match(),100)
  const saved=Array.from({length:limit-1},(_,i)=>({...first,finished:100-i}))
  let store=JSON.stringify([null,...saved])
  globalThis.localStorage={getItem:()=>store,setItem:(_,value)=>{store=value}}
  try{
    history.recordMatch(match())
    assert.equal(history.recent().length,limit)
    assert.equal(history.recent().at(-1).finished,saved.at(-1).finished)
    assert.equal(JSON.parse(store).length,limit)
  }finally{delete globalThis.localStorage}
})

test('unreadable records cannot hide another tab’s newer report during recovery',async t=>{
  const history=await import('../web/history.js?damaged-retry')
  const id=heroes[0].id,first={...snapshot(match(),100),totals:{[id]:400}}
  let now=150,store=JSON.stringify([first])
  t.mock.method(Date,'now',()=>now)
  globalThis.localStorage={getItem:()=>store,setItem(){throw Error('full')}}
  try{
    history.recordMatch(match())
    const unknown={finished:220,player:999,futureField:'preserve'}
    const other={...first,finished:200,totals:{[id]:420}}
    store=JSON.stringify([null,unknown,other,first])
    now=250
    globalThis.localStorage.setItem=(_,value)=>{store=value}
    history.recordMatch(match())
    const saved=history.recent()
    assert.deepEqual(saved.map(r=>r.finished),[250,200,150,100])
    assert.deepEqual(saved.map(r=>r.proficiency),[460,440,420,400])
    assert.deepEqual(JSON.parse(store).at(-1),unknown)
  }finally{delete globalThis.localStorage}
})

test('a long storage outage retains cumulative progress and newer matches from another tab',async t=>{
  const history=await import('../web/history.js?outage')
  const id=heroes[0].id
  let now=150
  t.mock.method(Date,'now',()=>now++)
  let store=JSON.stringify([{...snapshot(match(),100),totals:{[id]:400}}])
  globalThis.localStorage={getItem:()=>store,setItem(){throw Error('quota')}}
  try{
    for(let i=0;i<limit+2;i++)history.recordMatch(match())
    assert.equal(history.recent().length,limit)
    assert.equal(history.heroTotals()[id],400+(limit+2)*20)
    // A match finished in another tab while our writes were blocked.
    store=JSON.stringify([{...snapshot(match(),200),totals:{[id]:420}},...JSON.parse(store)])
    now=250
    globalThis.localStorage.setItem=(_,value)=>{store=value}
    history.recordMatch(match())
    assert.equal(history.heroTotals()[id],420+(limit+3)*20)
    const [latest,other,earlier]=history.recent()
    assert.deepEqual([latest.finished,other.finished,earlier.finished],[250,200,150+limit+1])
    assert.deepEqual([latest.proficiency,other.proficiency,earlier.proficiency],[880,860,840])
    assert.equal(JSON.parse(store).length,limit)
  }finally{delete globalThis.localStorage}
})

test('XP lead tracks cumulative progress, including fractional rewards, through level 15',()=>{
  const g=new Match(heroes[0])
  const [a,b]=g.heroes
  a.xp=xpNeeded(1)+.8
  b.xp=.4
  g.time=10
  sampleEconomy(g)
  assert.deepEqual(g.trend.at(-1).slice(3),[161,0])
  a.xp-=xpNeeded(a.level++)
  g.time=20
  sampleEconomy(g)
  assert.deepEqual(g.trend.at(-1).slice(3),[161,0])
  g.heroes[5].level=maxLevel
  g.heroes[5].xp=123
  g.time=30
  sampleEconomy(g)
  let cap=0
  for(let i=1;i<maxLevel;i++)cap+=xpNeeded(i)
  assert.deepEqual(g.trend.at(-1).slice(3),[161,cap])
})

test('XP lead rounds fractional awards only after summing both teams separately',()=>{
  const g=new Match(heroes[0])
  g.wave=Infinity
  g.bot=g.playerActions=g.defend=()=>{}
  g.time=30
  for(const h of g.heroes)h.xp=.4
  for(let i=0;i<180;i++)g.tick(1/30)
  // Five heroes each have 12.4 XP. A combat event at 0:36 saves
  // this sample even though it is between the ten-second checkpoints.
  g.objectives.push({time:g.time,team:0,name:'Fire Falcon',by:g.player.hero.name})
  sampleEconomy(g)
  assert.deepEqual(g.trend.at(-1).slice(3),[62,62])
  g.player.xp-=.00001
  g.time=40
  sampleEconomy(g)
  assert.deepEqual(g.trend.at(-1).slice(3),[61,62])
})

test('gold lead samples capture purchases, payouts and a lead change without recording every frame',()=>{
  const g=new Match(heroes[0])
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  assert.deepEqual(g.trend,[[0,1500,1500,0,0]])
  g.buy(g.player,1)
  g.tick(.01)
  assert.equal(g.trend.length,1)
  g.time=10
  g.tick(.01)
  assert.deepEqual(g.trend.at(-1),[10.01,1500,1500,0,0])
  g.hurt(g.heroes[5],g.player,1e6)
  g.tick(.01)
  const [,blue,red]=g.trend.at(-1)
  assert.ok(red>blue)
  assert.equal(g.trend.length,3)
  g.tick(.01)
  assert.equal(g.trend.length,3)
  const ally=g.heroes[1]
  g.hurt(ally,g.defenses.find(d=>d.team===1&&d.kind==='tower'&&d.tier===3),1e6)
  g.tick(.01)
  const [,b,r]=g.trend.at(-1)
  assert.ok(b>r)
  assert.equal(g.trend.length,4)
  g.winner=0
  const data=snapshot(g)
  assert.deepEqual(restoreReport(data).trend,g.trend)
  data.trend=data.trend.map(p=>p.slice(0,3))
  assert.deepEqual(restoreReport(data).trend,data.trend)
  data.trend[1].push(3)
  assert.throws(()=>restoreReport(data),/Invalid match record/)
  delete data.trend
  assert.deepEqual(restoreReport(data).trend,[])
})

test('hero reports preserve post-shield damage by target and type, ranks, common spell and Arcana',()=>{
  const g=new Match(heroes[0],{arcana:{}}),p=g.player,e=g.heroes[5],f=g.heroes[6]
  g.hurt(p,e,200)
  const physical=p.damage
  g.hurt(p,e,300,true)
  const magic=p.damage-physical
  f.hp=150;f.shield=40
  g.hurt(p,f,100,false,true)
  g.hurt(p,f,1000,false,true)
  g.winner=0
  const data=snapshot(g,100)
  p.damageTo[e.hero.id][0]=0
  p.ranks[0]=5
  const u=restoreReport(JSON.parse(JSON.stringify(data))).player
  assert.deepEqual(u.damageTo[e.hero.id],[physical,magic,0])
  assert.deepEqual(u.damageTo[f.hero.id],[0,0,150])
  assert.equal(u.damage,physical+magic+150)
  assert.equal(u.common,p.common)
  assert.deepEqual(u.ranks,[0,1,0])
  assert.deepEqual(u.arcana,p.arcana)
})

test('legacy reports omit unknown hero details and ignore invalid loadout fields',()=>{
  const data=snapshot(match()),h=data.heroes[0]
  delete h.damageTo
  h.common='constructor'
  h.ranks=[1,-1,0]
  h.arcana=[1]
  const u=restoreReport(data).player
  for(const key of ['common','ranks','arcana','damageTo'])assert.equal(u[key],undefined)
  h.damageTo=[[heroes[1].id,-10,0,0]]
  assert.throws(()=>restoreReport(data))
})

test('reuse teams restores every hero and lane with an editable bench and a fresh match',()=>{
  for(const pick of heroes)for(const [lane] of positions){
    const previous=new Match(assigned(pick,lane),{},null,draftPool(()=>.63))
    previous.winner=1
    previous.player.level=15
    previous.heroes[1].common='sprint'
    previous.heroes[9].common='cleanse'
    const report=restoreReport(snapshot(previous))
    const setup=draftFromReport(report)
    assert.equal(setup.pick,pick)
    assert.equal(setup.assignment.lane,lane)
    assert.deepEqual(new Set(setup.pool),new Set(heroes))
    const next=new Match(setup.assignment,{},null,setup.pool,setup.botSpells)
    const slots=g=>g.heroes.map(u=>[u.hero.id,u.hero.lane,u.team,u.spawn,u.common])
    assert.deepEqual(slots(next),slots(previous))
    assert.equal(next.player.level,1)
    assert.equal(next.winner,null)
  }
})

test('history with duplicate heroes or impossible bot lanes cannot seed a draft',()=>{
  const data=snapshot(match())
  data.heroes[1].lane=data.heroes[2].lane
  assert.equal(draftFromReport(restoreReport(data)),null)
  data.heroes[1]=data.heroes[2]
  assert.equal(draftFromReport(restoreReport(data)),null)
})

test('build history preserves duplicate components, actual gold changes, swaps and conversions',()=>{
  const g=new Match(heroes[0]),p=g.player
  p.gold=20000
  assert.ok(purchase(p,1)&&purchase(p,1))
  p.roamClock=45.9
  assert.ok(purchase(p,indexOf(1121)))
  assert.ok(sell(p,0))
  assert.equal(sell(p,0),false)
  assert.ok(purchase(p,indexOf(1426)))
  assert.equal(purchase(p,indexOf(1423)),false)
  p.roamClock=g.time=346
  assert.ok(purchase(p,indexOf(1423)))
  assert.ok(purchase(p,indexOf(1337)))
  spentSanctuary(p)
  g.winner=0
  const data=snapshot(g)
  assert.equal(data.heroes[0].buildLog[2][2],1121)
  const restored=restoreReport(JSON.parse(JSON.stringify(data))).player
  assert.deepEqual(restored.buildLog,p.buildLog)
  const log=restored.buildLog
  assert.deepEqual(log.map(e=>e.action),['buy','buy','upgrade','sell','buy','swap','buy','convert'])
  assert.deepEqual(log[1].bag,[1,1])
  assert.deepEqual(log[2],{at:45,action:'upgrade',item:indexOf(1121),gold:-300,used:[1,1],bag:[indexOf(1121)]})
  assert.equal(log[3].gold,510)
  assert.equal(log[5].gold,0)
  assert.deepEqual(log.at(-1).bag,[indexOf(1423),indexOf(1349)])
  assert.equal(log.reduce((gold,e)=>gold+e.gold,20000),p.gold)
  delete data.heroes[0].buildLog
  assert.equal(restoreReport(data).player.buildLog,undefined)
})

test('saved build events require known items, valid slots, actions and ordered times',()=>{
  const data=snapshot(match())
  const rows=data.heroes[0].buildLog
  const [entry]=rows
  for(const [i,value] of [[0,291],[1,'<b>'],[2,-1],[3,'100'],[4,[-1]],[5,Array(7).fill(entry[2])]]){
    rows[0]=entry.with(i,value)
    assert.throws(()=>restoreReport(data))
  }
  rows.splice(0,1,entry.with(0,1),entry)
  assert.throws(()=>restoreReport(data))
})

test('each hero recovers from its own latest usable proficiency checkpoint',async()=>{
  const history=await import('../web/history.js?partial-totals')
  const id=heroes[0].id,other=heroes[1].id
  const loss=new Match(heroes[1])
  loss.winner=1
  const old={...snapshot(match(),100),totals:{[id]:400,[other]:50}}
  const newer=snapshot(loss,200)
  const latest={...snapshot(match(),300),totals:{[id]:420,[other]:'bad'}}
  const damaged={...old,finished:150,heroes:[],totals:{[other]:900}}
  const expected={[id]:420,[other]:60}
  const reports=[latest,newer,damaged,old]
  assert.deepEqual(history.heroTotals(reports),expected)
  delete latest.totals[other]
  assert.deepEqual(history.heroTotals(reports),expected)
  let store=JSON.stringify(reports)
  globalThis.localStorage={getItem:()=>store,setItem:(_,value)=>{store=value}}
  try{
    history.recordMatch(match())
    const reloaded=await import('../web/history.js?partial-reloaded')
    assert.deepEqual(reloaded.heroTotals(),{[id]:440,[other]:60})
    assert.deepEqual(JSON.parse(store)[0].totals,{[id]:440,[other]:60})
  }finally{delete globalThis.localStorage}
})

test('the last displayed second survives fractional clock drift in builds and fight tracks',()=>{
  const g=new Match(heroes[0])
  let end=0
  for(let i=0;i<1800;i++)end+=1/30
  assert.ok(end<60)
  g.time=g.player.roamClock=end
  assert.ok(purchase(g.player,1))
  g.hurt(g.player,g.heroes[5],100,false,true)
  g.winner=0
  const data=JSON.parse(JSON.stringify(snapshot(g)))
  const restored=restoreReport(data)
  assert.equal(restored.player.buildLog[0].at,60)
  assert.deepEqual(restored.player.fights.damage,[60,100])
  const player=data.heroes.find(h=>h.hero===data.player)
  player.fights.damage[0]=61
  assert.equal(restoreReport(data).player.fights,undefined)
  player.buildLog[0][0]=61
  assert.throws(()=>restoreReport(data))
})

test('hero proficiency survives the history limit, backfills old reports and counts each finish once',async()=>{
  const history=await import('../web/history.js?progress')
  const {heroTotals}=history
  const first=heroes[0],second=heroes[1]
  let store=JSON.stringify([null,{player:first.id,totals:{[first.id]:900}},snapshot(match())])
  globalThis.localStorage={getItem:()=>store,setItem:(_,value)=>{store=value}}
  try{
    assert.deepEqual(heroTotals(),{[first.id]:20})
    const loss=new Match(second)
    history.recordMatch(loss)
    assert.equal(heroTotals()[second.id],undefined)
    loss.winner=1
    history.recordMatch(loss)
    history.recordMatch(loss)
    assert.equal(loss.proficiency,10)
    for(let i=0;i<limit+1;i++)history.recordMatch(match())
    assert.deepEqual(heroTotals(),{[first.id]:(limit+2)*20,[second.id]:10})
    assert.equal(history.recent()[0].proficiency,(limit+2)*20)
    globalThis.localStorage.setItem=()=>{throw Error('quota')}
    history.recordMatch(match())
    assert.equal(heroTotals()[first.id],(limit+3)*20)
  }finally{delete globalThis.localStorage}
})

test('each proficiency emblem starts at its cumulative threshold',async()=>{
  const {proficiency}=await import('../web/proficiency.js')
  const tiers=[0,100,400,1400,3400]
  for(const [index,total] of tiers.entries()){
    assert.deepEqual(proficiency(total),{total,tier:index+1,start:total,next:tiers[index+1]})
    if(index)assert.equal(proficiency(total-1).tier,index)
  }
  assert.equal(proficiency(3500).tier,5)
})

test('reuse teams restores lane swaps even after a substitute puts a swapped bot on the bench',()=>{
  const pick=heroes[0]
  let pool=swapBotLanes(pick,heroes,1,'Mid Lane','Jungle')
  pool=swapBotLanes(pick,pool,0,'Roaming','Farm Lane')
  const used=new Set(matchTeams(pick,pool).flat().map(h=>h.id))
  const sub=pool.find(h=>h.lane==='Mid Lane'&&!used.has(h.id))
  pool=replaceBot(pick,pool,1,'Mid Lane',sub.id)
  const g=new Match(pick,{},null,pool)
  g.winner=0
  const setup=draftFromReport(restoreReport(snapshot(g)))
  const next=new Match(setup.assignment,{},null,setup.pool,setup.botSpells)
  const slots=m=>m.heroes.map(u=>[u.hero.id,u.hero.lane,u.team,u.spawn,u.common])
  assert.deepEqual(slots(next),slots(g))
  assert.deepEqual(setup.pool.map(h=>h.lane).sort(),heroes.map(h=>h.lane).sort())
  for(const hero of heroes)for(const [lane] of positions){
    const draft=matchTeams(assigned(hero,lane),setup.pool)
    assert.equal(new Set(draft.flat().map(h=>h.id)).size,10)
  }
})

test('reuse lets default spells follow a lane swap and keeps explicit spells on heroes',()=>{
  const pick=heroes[0],enemy=matchTeams(pick,heroes)[1]
  const mid=enemy.find(h=>h.lane==='Mid Lane')
  for(const fixed of [false,true]){
    const g=new Match(pick,{},null,heroes,fixed?{[mid.id]:'flash'}:{})
    g.winner=1
    const {assignment,pool,botSpells}=draftFromReport(restoreReport(snapshot(g)))
    const swapped=swapBotLanes(assignment,pool,1,'Mid Lane','Jungle')
    const next=new Match(assignment,{},null,swapped,botSpells)
    const spell=lane=>next.heroes.find(u=>u.team===1&&u.hero.lane===lane).common
    assert.equal(spell('Jungle'),fixed?'flash':'smite')
    assert.equal(spell('Mid Lane'),'flash')
  }
})

test('the same Smite upgrade is shown in planned, live and saved builds without changing the draft spell',async()=>{
  const {equippedSpell}=await import('../web/common.js')
  const {levelUnit}=await import('../web/skill-preview.js')
  const g=match(),u=g.player
  Object.assign(u,{common:'smite',level:12,gold:5000})
  assert.ok(purchase(u,indexOf(1511)))
  const spell=equippedSpell(u)
  assert.equal(spell.name,'Smite Aura')
  assert.match(spell.description,/2700 true damage/)
  assert.match(spell.description,/365 true damage/)
  assert.deepEqual(equippedSpell(levelUnit(u.hero,{},12,1,'smite')),spell)
  const saved=restoreReport(JSON.parse(JSON.stringify(snapshot(g,100))))
  assert.equal(saved.player.common,'smite')
  assert.deepEqual(equippedSpell(saved.player),spell)
  assert.ok(sell(u,u.bag.indexOf(indexOf(1511))))
  assert.equal(equippedSpell(u).name,'Smite')
  assert.equal(equippedSpell(saved.player).name,'Smite Aura')
})

test('saved executions retain the team portrait and attacker name in the combat log and recap',()=>{
  const g=new Match(heroes[0])
  g.time=200
  const siege=Object.assign(g.add(0,'minion',g.heroes[5],500,50,6),{siege:true})
  g.hurt(siege,g.heroes[5],1e6)
  g.hurt(g.bases[1],g.player,1e6)
  g.winner=1
  const saved=restoreReport(JSON.parse(JSON.stringify(snapshot(g,200))))
  const report=combatReport(saved,String)
  assert.match(report,/notify-cannon-blue\.png" alt="Siege minion"/)
  assert.match(report,/notify-crystal-red\.png" alt="Crystal"/)
  assert.equal(saved.combatLog.at(-1).recap.hits.at(-1).source,'Crystal')
})

test('reuse restores cross-team lane trades and an off-lane substitute with a manual spell',()=>{
  const pick=heroes[0]
  const ally=matchTeams(pick,heroes)[0].find(h=>h.lane==='Roaming')
  const enemy=matchTeams(pick,heroes)[1].find(h=>h.lane==='Jungle')
  let pool=replaceBot(pick,heroes,1,'Jungle',ally.id)
  const bench=pool.find(h=>h.lane==='Mid Lane'&&!matchTeams(pick,pool).flat().includes(h))
  pool=replaceBot(pick,pool,0,'Farm Lane',bench.id)
  const g=new Match(pick,{},null,pool,{[bench.id]:'stun'})
  g.winner=1
  const setup=draftFromReport(restoreReport(snapshot(g)))
  const replay=new Match(setup.assignment,{},null,setup.pool,setup.botSpells)
  const slot=id=>replay.heroes.find(u=>u.hero.id===id)
  assert.equal(slot(enemy.id).team,0)
  assert.equal(slot(enemy.id).common,'heal')
  assert.equal(slot(ally.id).team,1)
  assert.equal(slot(ally.id).common,'smite')
  assert.equal(slot(bench.id).hero.lane,'Farm Lane')
  assert.equal(slot(bench.id).common,'stun')
})

test('reused teams keep bot Arcana by hero and take the player page from current settings',async()=>{
  const {preset,bonuses}=await import('../web/arcana.js')
  const {levelUnit}=await import('../web/skill-preview.js')
  const pick=heroes[0],pool=draftPool()
  const [[,ally],[enemy]]=matchTeams(pick,pool)
  const pages={[ally.id]:preset('Tank'),[enemy.id]:preset('Magic'),[pick.id]:preset('Support')}
  pages[enemy.id][5]--
  pages[enemy.id][2]++
  const g=new Match(pick,{arcana:{}},null,pool,{},undefined,{arcana:pages})
  g.winner=0
  const report=restoreReport(snapshot(g))
  const setup=draftFromReport(report)
  assert.equal(setup.botLoadouts.arcana[pick.id],undefined)
  const personal={[pick.id]:preset('Physical'),[ally.id]:preset('Speed')}
  const replay=new Match(setup.assignment,{arcana:personal},null,setup.pool,setup.botSpells,setup.difficulty,setup.botLoadouts)
  assert.deepEqual(replay.player.arcana,personal[pick.id])
  for(const h of [ally,enemy]){
    const bot=replay.heroes.find(u=>u.hero.id===h.id)
    assert.deepEqual(bot.arcana,pages[h.id])
    assert.deepEqual(bot.arcanaStats,bonuses(pages[h.id]))
    assert.equal(bot.max,levelUnit(h,{arcana:setup.botLoadouts.arcana},1).max)
    assert.notEqual(bot.arcana,setup.botLoadouts.arcana[h.id])
  }
})

test('bot equipment plans survive unfinished purchases and malformed history plans are ignored',()=>{
  const pool=draftPool(),pick=heroes[0],enemy=matchTeams(pick,pool)[1][0]
  const ids=[1531,1422,1131,1132,1133,1134]
  const builds={[enemy.id]:ids,[pick.id]:ids}
  const g=new Match(pick,{},null,pool,{[enemy.id]:'smite'},'hard',{builds})
  assert.equal(g.player.botBuild,undefined)
  assert.deepEqual(g.heroes[5].botBuild,ids)
  g.winner=0
  const data=snapshot(g)
  const setup=draftFromReport(restoreReport(data))
  assert.deepEqual(setup.botLoadouts.builds,{[enemy.id]:ids})
  const next=new Match(setup.assignment,{},null,setup.pool,{[enemy.id]:'flash'},setup.difficulty,setup.botLoadouts)
  assert.notEqual(next.heroes[5].botBuild[0],1531)
  assert.equal(setup.botLoadouts.builds[enemy.id][0],1531)
  data.heroes[5].botBuild[1]=-1
  assert.deepEqual(draftFromReport(restoreReport(data)).botLoadouts.builds,{})
})

test('reuse preserves all fifteen planned bot ranks and ignores illegal orders',async()=>{
  const {completeOrder}=await import('../web/skill-order.js')
  const g=new Match(heroes[0])
  g.winner=0
  const order=completeOrder([1,0,1,0,2])
  g.heroes[5].skillOrder=order
  const data=snapshot(g)
  const {orders}=draftFromReport(restoreReport(data)).botLoadouts
  assert.equal(orders[g.player.hero.id],undefined)
  assert.deepEqual(orders[g.heroes[5].hero.id],order)
  data.heroes[5].botOrder[0]=2
  assert.equal(draftFromReport(restoreReport(data)).botLoadouts.orders[g.heroes[5].hero.id],undefined)
})

test('disabled roaming gear keeps its slot and gold value without adding stats in a saved match',async()=>{
  const {buildStats}=await import('../web/live-score.js')
  const {gearReport}=await import('../web/gear-report.js')
  const g=new Match(heroes[0]),[u,a]=g.heroes
  const base=buildStats(u)
  u.gold=3000
  const i=indexOf(1724)
  assert.ok(purchase(u,i))
  assert.ok(buildStats(u)[0]>base[0])
  assert.ok(purchase(a,indexOf(1701)))
  assert.equal(gearReport(g,i,true).state,'Inactive')
  assert.deepEqual(buildStats(u),base)
  g.winner=0
  const record=JSON.parse(JSON.stringify(snapshot(g)))
  const restored=restoreReport(record).player
  assert.deepEqual(restored.bag,[i])
  assert.equal(wealth(restored),3000)
  assert.deepEqual(buildStats(restored),base)
  delete record.heroes[0].inactiveRoam
  assert.ok(buildStats(restoreReport(record).player)[0]>base[0])
})

test('boss steal gold and the finisher survive reports, including old objectives without a bonus',()=>{
  const g=new Match(heroes[0])
  g.time=239.95
  g.tick(.05)
  const [b,v]=g.bosses
  g.hurt(g.heroes[5],b,b.hp-500,true)
  g.hurt(g.player,b,1e6,true)
  g.hurt(g.player,v,1e6,true)
  g.winner=0
  const data=JSON.parse(JSON.stringify(snapshot(g,100)))
  const report=restoreReport(data)
  assert.equal(report.objectives[0].steal,60)
  assert.equal(report.objectives[0].by,g.player.hero.name)
  assert.equal(report.objectives[1].steal,undefined)
  assert.equal(report.player.value,wealth(g.player))
  data.objectives[0].steal='invalid'
  assert.throws(()=>restoreReport(data),/Invalid match record/)
})
