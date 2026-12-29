import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {healingForecast,teamHealing,startRecovery} from '../web/recovery.js'
import {dewPreview} from '../web/dew.js'
import {healthSegments} from '../web/health.js'
import {statusList} from '../web/status-list.js'
import {projectSequence,projectHits} from '../web/team-aid.js'
import {intimidateForecast} from '../web/intimidate-forecast.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function scene(){
  const g=new Match(heroes.find(h=>h.id===184),{leadAim:true})
  const [u,a,b,,,e]=g.heroes
  g.time=20
  g.wave=Infinity
  g.bot=g.defend=g.playerActions=()=>{}
  Object.assign(u,{x:48,y:50,ranks:[1,1,1],revealed:30})
  for(const [i,h] of [a,b].entries())
    Object.assign(h,{x:50,y:50+i,hp:1000+i*50,max:4000,vanguardAt:26,revealed:30})
  const step=n=>{while(n-->0)g.tick(1/30)}
  const cast=(...slots)=>{for(const slot of slots)assert.ok(g.cast(u,slot))}
  const plan=h=>healingForecast(h,g.time,g)
  return {g,u,a,b,e,step,cast,plan}
}

test('the remaining nine Tunes alternate after Hymn, with the same totals on badges and bars',()=>{
  const {g,u,a,b,step,cast,plan}=scene()
  cast(0,2)
  step(1)
  g.player=a
  const state=()=>[u.healing,u.recipient===a,u.song.left,u.tune.left,g.queue.length,g.seed,a.hp,b.hp]
  const before=state()
  const estimates=teamHealing(g,0)
  assert.deepEqual([plan(a).hp,plan(b).hp],[660,750])
  assert.deepEqual(statusList(g).find(s=>s.key==='allySong').label,['Hymn ×5','Tune ×4'])
  assert.deepEqual(state(),before)
  const hp=[a.hp,b.hp]
  let order=''
  for(let i=0;i<142;i++){
    const n=u.tune.left
    step(1)
    if(n!==u.tune.left)order+=u.recipient===a?'A':'B'
  }
  assert.equal(order,'BABABABAB')
  for(const [i,h] of [a,b].entries()){
    const bar=healthSegments(h,20+1/30,true,estimates.get(h))
    near(bar.pending,h.hp-hp[i])
    assert.equal(healthSegments(h,g.time,false,estimates.get(h)).pending,0)
    assert.equal(plan(h),undefined)
  }
})

test('shared timestamps keep cast order, exact range and roster ties through a healing penalty',()=>{
  for(const slots of [[0,2],[2,0]]){
    const {g,u,a,b,step,cast,plan}=scene()
    Object.assign(a,{x:52,hp:1000,wounded:21.5})
    Object.assign(b,{x:53,y:50,hp:1000})
    cast(...slots)
    const expected=[plan(a),plan(b)]
    step(1)
    assert.equal(u.recipient===a,slots[0]===2)
    step(135)
    for(const [i,h] of [a,b].entries())near(expected[i].hp,h.hp-1000)
    near(u.healing,expected[0].hp+expected[1].hp)
    assert.ok(!expected[1].rows.some(r=>r.key==='song'))
  }
})

test('scheduled personal healing can redirect Tune and the HP cap is spent just once',()=>{
  const {g,u,a,b,step,cast,plan}=scene()
  a.hp=3600.5
  b.hp=3650
  startRecovery(g,a,'recoverUntil')
  cast(2,0)
  const first=plan(a),other=plan(b)
  near(first.hp,399.5)
  near(other.hp,350)
  step(1)
  assert.equal(u.recipient,b)
  step(135)
  near(u.healing,first.hp+other.hp-first.rows.find(r=>r.key==='recoverUntil').hp)
  assert.equal(a.hp,a.max)
  assert.equal(b.hp,b.max)
})

test('Lead tracks teammates crossing either edge even when the opposing team has no sight',()=>{
  for(const x of [49,41]){
    const {g,a,b,step,cast,plan}=scene()
    a.x=x
    b.x=60
    g.concealed=(h,team)=>team!==h.team
    g.bot=(h,dt)=>{if(h===a)g.walk(a,{x:1,y:0},dt)}
    step(4)
    cast(0,2)
    const before=a.hp,expected=plan(a)?.hp
    assert.ok(!a.observed&&expected>0&&expected<1260)
    g.settings.leadAim=false
    assert.equal(plan(a)?.hp??0,x===49?1260:0)
    g.settings.leadAim=true
    step(136)
    near(a.hp-before,expected)
  }
})

test('damage changes the next Tune recipient and both defenses before same-tick impacts',()=>{
  const {g,u,a,b,e,step,cast}=scene()
  g.player=e
  cast(0,2)
  step(1)
  assert.equal(u.recipient,a)
  const hits=[ [15,415,true],[30,180,false],[45,210,true],[61,350,false] ]
    .map(([tick,power,magic])=>({at:20+tick/30,power,u:e,magic}))
  const state=()=>[a.hp,a.ward,a.wardEnd,b.hp,b.wardEnd,u.healing,g.queue.length,u.tune.left]
  const snapshot=state()
  const expected=projectSequence(g,a,hits)
  const last=projectHits(g,a,hits)
  assert.deepEqual(state(),snapshot)
  for(const [i,hit] of hits.entries()){
    step(Math.round((hit.at-g.time)*30))
    if(i<2)assert.equal(u.recipient===a,i===1)
    const before=a.hp
    g.hurt(e,a,hit.power,hit.magic)
    near(expected[i].hpLoss,before-a.hp)
    near(expected[i].hp,a.hp)
  }
  near(last.health,a.hp)
})

test('a hidden caster or hidden lower-health teammate cannot influence an aim preview',()=>{
  const {g,u,a,b,e,cast}=scene()
  g.player=e
  b.hp=100
  cast(0,2)
  const forecast=()=>projectSequence(g,a,[{at:20.5,power:100,pure:true,u:e}])[0].hp
  near(forecast(),1020)
  g.concealed=(h,team)=>h.team!==team&&h===b
  near(forecast(),1200)
  g.concealed=(h,team)=>h.team!==team&&h===u
  near(forecast(),900)
  u.hp=0
  g.concealed=()=>false
  near(forecast(),900)
})

test('the defender sees a scheduled allied heal even when the player attacking it cannot',()=>{
  const {g,u,a,e,step,cast}=scene()
  g.player=e
  Object.assign(a,{hp:245,common:'intimidate'})
  Object.assign(e,{x:58,y:50,revealed:30})
  g.attack(e,a)
  step(5)
  assert.ok(intimidateForecast(g,a))
  cast(0)
  assert.equal(intimidateForecast(g,a),undefined)
  g.concealed=(h,team)=>h===u&&h.team!==team
  assert.equal(intimidateForecast(g,a),undefined)
  step(18)
  near(a.hp,87.96)
  assert.ok(!a.guardUntil)
})

test('a new Recovery and Tune share the first queue pass in either registration order',()=>{
  for(const recoverFirst of [true,false]){
    const {g,u,a,b,step,cast,plan}=scene()
    const recover=()=>startRecovery(g,a,'recoverUntil')
    if(recoverFirst)recover()
    cast(2)
    if(!recoverFirst)recover()
    const plans=[plan(a),plan(b)]
    step(1)
    assert.equal(u.recipient===b,recoverFirst)
    step(135)
    near(a.hp-1000,plans[0].hp)
    near(b.hp-1050,plans[1].hp)
  }
})

test('the Dew preview spends both grants before reallocating Tune between the two recipients',()=>{
  const {g,u,a,b,cast,step,plan}=scene()
  Object.assign(a,{hp:2900,roam:{tier:1}})
  b.hp=2900
  const drop=Object.assign(g.dew[1],{x:a.x,y:a.y,ready:g.time})
  cast(2)
  g.player=a
  const {ally,direct,shared}=dewPreview(g,drop)
  assert.equal(ally===b,true)
  assert.deepEqual([direct.hp,shared.hp],[900,560])
  assert.equal(a.hp+b.hp,5800)
  g.collectDew()
  const actual=(h,key)=>h.hp-2900+plan(h).rows.find(r=>r.key===key).hp
  near(actual(a,'dewUntil'),direct.hp)
  near(actual(b,'sharedDewUntil'),shared.hp)
  step(136)
  near(a.hp+b.hp-5800-u.healing,direct.hp+shared.hp)
  near(a.healing,shared.hp)
})

test('a shielded impact interrupts Recovery while direct Dew lasts until HP loss and shared Dew continues',()=>{
  const {g,a,e,cast,step}=scene()
  g.player=e
  Object.assign(a,{shield:150,shieldUntil:24})
  startRecovery(g,a,'recoverUntil')
  startRecovery(g,a,'dewUntil',{health:60,mana:0})
  startRecovery(g,a,'sharedDewUntil',{health:36,mana:0})
  cast(0,2)
  const hits=[20.5,21.5,22.5].map(at=>({at,power:150,pure:true,u:e}))
  const expected=projectSequence(g,a,hits)
  assert.equal(a.recoverUntil,25)
  for(const [i,hit] of hits.entries()){
    step(Math.round((hit.at-g.time)*30))
    g.hurt(e,a,hit.power,false,true)
    near(expected[i].hp,a.hp)
    assert.equal(a.recoverUntil,0)
    assert.equal(a.dewUntil,i?0:25)
    assert.equal(a.sharedDewUntil,25)
  }
})

test('solo Recovery, Dew and Shared Dew match real hits without a team heal nearby',()=>{
  for(const key of ['recoverUntil','dewUntil','sharedDewUntil']){
    const {g,a,e,step}=scene()
    g.player=e
    if(key!=='recoverUntil')Object.assign(a,{shield:150,shieldUntil:24})
    startRecovery(g,a,key,key==='recoverUntil'?undefined:{health:60,mana:0})
    const hits=[20+1/30,21,22].map(at=>({at,power:150,pure:true,u:e}))
    const plans=structuredClone(a.healPlans)
    const expected=projectSequence(g,a,hits)
    assert.deepEqual(a.healPlans,plans)
    for(const [i,hit] of hits.entries()){
      step(Math.round((hit.at-g.time)*30))
      g.hurt(e,a,hit.power,false,true)
      near(expected[i].hp,a.hp)
    }
  }
})

test('only observable, current-life pulses due by contact can avert a projected KO',()=>{
  const {g,a,e}=scene()
  g.player=e
  startRecovery(g,a,'sharedDewUntil',{health:60,mana:0})
  const hp=at=>projectSequence(g,a,[{at,u:e,power:1100,pure:true}])[0].hp
  assert.equal(hp(21-1/30),0)
  assert.equal(hp(21),20)
  g.concealed=h=>h===a
  assert.equal(hp(21),0)
  g.player=a
  assert.equal(hp(21),20)
  g.replay=true
  assert.equal(hp(21),0)
  g.replay=false
  a.life++
  assert.equal(hp(21),0)
})

test('Holy Vanguard can redirect Tune to another ally before an incoming hit',()=>{
  const {g,u,a,b,e,step,cast,plan}=scene()
  g.player=e
  a.hero=heroes.find(h=>h.id===166)
  a.vanguardAt=20.25
  b.hp=1150
  cast(2)
  const next=plan(b).rows.find(r=>r.key==='tune')
  assert.equal(next.next,20.5)
  const [predicted]=projectSequence(g,b,[{at:20.5,u:e,power:200,magic:true}])
  assert.equal(a.vanguardAt,20.25)
  step(1)
  assert.equal(u.recipient,a)
  step(14)
  assert.equal(u.recipient,b)
  near(b.hp,1150+next.first)
  g.hurt(e,b,200,true)
  near(b.hp,predicted.hp)
})
