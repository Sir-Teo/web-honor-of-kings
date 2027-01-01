import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {healthRegen} from '../web/progression.js'
import {dewPreview} from '../web/dew.js'
import {dewSlot} from '../web/dew-visuals.js'
import {healingForecast,recoveryEstimate,nextRegeneration,startRecovery} from '../web/recovery.js'
import {statusList} from '../web/status-list.js'
import {healthSegments} from '../web/health.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {dewEvents,paintRecordedDew} from '../web/dew-recording.js'

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y)

// Observe actual grants before each tick's passive regeneration. A tick
// may contain both a Dew and a Recovery pulse in registration order.
function liveGrants(g,n){
  g.wave=Infinity
  g.bot=g.defend=g.playerActions=g.collectDew=()=>{}
  const p=g.player,totals={hp:0,mana:0}
  let hp,mana
  const pulse=g.healingPulse
  g.healingPulse=function(u,...args){
    if(u===p){
      totals.hp+=u.hp-hp
      totals.mana+=u.mana-mana
      hp=u.hp
      mana=u.mana
    }
    pulse.call(this,u,...args)
  }
  while(n-->0){
    hp=p.hp
    mana=p.mana
    g.tick(1/30)
  }
  g.healingPulse=pulse
  return totals
}

function arena(){
  const g=new Match(heroes[1]),p=g.player,d=g.dew[1],a=g.heroes[2],e=g.heroes[5]
  g.time=61
  Object.assign(p,{x:d.x,y:d.y,hp:500,mana:0,max:5000,maxMana:600})
  Object.assign(a,{x:d.x+4,y:d.y,hp:400,mana:0,max:5000,maxMana:600,roam:{tier:1}})
  // Resolve only queued effects so passive HP and MP regeneration cannot
  // obscure a later pulse at a penalty or Bloodline boundary.
  function at(t){
    g.time=t
    for(const job of g.queue.splice(0)){
      if(job.at<=t+1e-8)job.fn()
      else g.queue.push(job)
    }
  }
  return {g,p,a,d,e,at}
}

test('the hover grant and all remaining direct and shared pulses account for expiry, gear and independent caps',()=>{
  const {g,p,a,d,at}=arena()
  Object.assign(p,{imperil:64,wounded:62,level:4,bonus:{health:1000},defenseItems:new Set([1334])})
  Object.assign(a,{mana:584,hp:4800})
  const before=[p.hp,p.mana,a.hp,a.mana,d.ready,g.queue.length]
  const preview=dewPreview(g,d)
  assert.equal(preview.ally,a)
  assert.equal(preview.shared.hp,200)
  assert.equal(preview.shared.mana,16)
  assert.deepEqual([p.hp,p.mana,a.hp,a.mana,d.ready,g.queue.length],before)
  assert.equal(healingForecast(p,g.time),undefined)
  g.collectDew()
  p.level=15
  p.bonus.health=0
  const first=p.hp,forecast=healingForecast(p,g.time)
  assert.equal(forecast.rows[0].left,4)
  assert.match(statusList(g).find(s=>s.key==='dewUntil').detail,/4 pulses left .*Next pulse in 1.0s/)
  for(let i=1;i<=4;i++)at(61+i)
  assert.ok(Math.abs(p.hp-first-forecast.hp)<1e-8)
  assert.equal(p.hp-500,preview.direct.hp)
  assert.equal(p.mana,preview.direct.mana)
  assert.equal(a.hp,5000)
  assert.equal(a.mana,600)
  assert.equal(healingForecast(p,g.time),undefined)
  assert.equal(healthSegments(p,g.time).preview,0)
})

test('new Recovery is queued, Dew is immediate and shields reserve space before both forecasts',()=>{
  const {g,p,d,at,e}=arena()
  g.recover(p)
  assert.equal(healingForecast(p,g.time).hp,750)
  g.collectDew()
  const h=healingForecast(p,g.time)
  assert.deepEqual(h.rows.map(r=>r.left),[5,4])
  assert.equal(h.hp,1650)
  assert.equal(h.mana,154)
  assert.equal(healthSegments(p,g.time,false).pending,0)
  p.shield=4000
  assert.equal(healthSegments(p,g.time).preview,275)
  at(61+1/30)
  assert.equal(healingForecast(p,g.time).hp,1500)
  g.hurt(e,p,1,false,true)
  assert.equal(healingForecast(p,g.time).hp,900)
  p.shield=0
  g.hurt(e,p,1,false,true)
  assert.equal(healthSegments(p,g.time).pending,0)
  assert.equal(dewPreview(g,d),undefined)
})

test('overlapping grants and Time Flux share the cap, and lives and replaced channels cannot inherit pulses',()=>{
  const {g,p,a,d,at}=arena()
  g.collectDew()
  Object.assign(a,{x:d.x,y:d.y})
  Object.assign(p,{x:d.x+3,hp:3950,flux:{damage:400,until:62.25}})
  d.ready=61
  g.collectDew()
  const h=healingForecast(p,61)
  assert.deepEqual(h.rows.map(r=>r.key),['dewUntil','sharedDewUntil'])
  assert.equal(h.flux,100)
  assert.equal(p.hp,4085)
  assert.equal(h.hp,915)
  p.life++
  assert.equal(healthSegments(p,61).pending,100)
  p.flux=null
  at(65)
  assert.equal(p.hp,4085)
  assert.equal(healthSegments(p,65).pending,0)
})

test('all six flower tracks, pickup attribution, bar estimates and tower removal seek in both directions',()=>{
  const {g,p,a,d,at,e}=arena()
  g.time=59
  beginRecording(g)
  const frames=[]
  function save(t){
    at(t)
    g.collectDew()
    captureFrame(g)
    frames.push({t,ready:g.dew.map(f=>f.ready),hp:g.heroes.map(u=>healthSegments(u,t).pending)})
  }
  Object.assign(p,{hp:501.37,defenseItems:new Set([1334])})
  save(60)
  save(61)
  g.hurt(e,p,1,false,true)
  save(61.25)
  save(63)
  save(65)
  const enemy=g.dew[4]
  Object.assign(e,{x:enemy.x,y:enemy.y,hp:400})
  save(68)
  save(69)
  save(134.9)
  save(135)
  d.tower.hp=0
  save(136)
  save(211)
  const {field}=structuredClone(finishRecording(g))
  const events=dewEvents(field.dew,g.heroes).sort((a,b)=>a.at-b.at)
  assert.equal(field.dew.length,6)
  assert.deepEqual(events.map(v=>[v.at,v.caster]),[[60,0],[68,5],[135,0],[211,5]])
  assert.match(events[0].name,new RegExp('shared Healing Dew with '+a.hero.name))
  assert.equal(field.dew[1].end,136)
  const {game,seek}=fieldPlayback(g,field)
  for(const {t,ready,hp} of [...frames].reverse().concat(frames)){
    seek(t,0)
    assert.deepEqual(game.dew.map(f=>f.ready),ready)
    assert.deepEqual(game.heroes.map(u=>healthSegments(u,t).pending),hp)
    const icons=[]
    paintRecordedDew({drawImage:(_,x,y)=>icons.push([x,y])},{naturalWidth:20},field.dew,t,100)
    assert.deepEqual(icons,game.dew.filter(f=>f.ready<=t&&f.tower.hp).map(f=>[f.x-5,f.y-5]))
  }
  delete field.dew
  const old=fieldPlayback(g,field)
  old.seek(63,0)
  assert.equal(old.game.dew[1].ready,60)
  assert.deepEqual(dewEvents(undefined,g.heroes),[])
})

test('held previews clear portraits, signal buttons, tower health and the tapped icon',()=>{
  const taken=[{left:0,right:250,top:0,bottom:96},{left:283,right:320,top:50,bottom:228},
    {left:163,right:258,top:124,bottom:138}]
  const box=dewSlot(228,190,23,166,66,320,568,taken,true)
  for(const r of [...taken,{left:205,right:251,top:166,bottom:237}])
    assert.ok(box.bottom<=r.top||box.top>=r.bottom||box.left>=r.right||box.right<=r.left)
  assert.ok(box.left>0&&box.right<320&&box.top>0&&box.bottom<568)
})


test('the forecast retains the last fraction of missing HP when a full-looking replay bar caps Time Flux',()=>{
  const {g,p}=arena()
  beginRecording(g)
  g.time=62
  Object.assign(p,{hp:p.max-.25,flux:{damage:1000,until:64}})
  captureFrame(g)
  g.time=64
  p.flux=null
  const {field}=finishRecording(g)
  const {game,seek}=fieldPlayback(g,field)
  seek(62,0)
  assert.equal(game.player.hp,p.max)
  assert.equal(healthSegments(game.player,62).pending,.25)
  assert.equal(healthSegments(game.player,62).preview,0)
  seek(64,0)
  assert.equal(healthSegments(game.player,64).pending,0)
  seek(61,0)
  assert.equal(healthSegments(game.player,61).pending,0)
})

test('inspecting Recovery previews only its own queued healing and leaves pulse order intact',()=>{
  for(const dew of [false,true]){
    const {g,p}=arena()
    Object.assign(p,{hp:3650,mana:490,wounded:g.time+.01,imperil:g.time+2})
    if(dew)g.collectDew()
    const before=[p.hp,p.mana,p.recoveryReady,g.healingOrder,g.queue.length]
    const preview=recoveryEstimate(g)
    assert.deepEqual([p.hp,p.mana,p.recoveryReady,g.healingOrder,g.queue.length],before)
    assert.equal(preview.left,5)
    assert.ok(g.recover(p))
    const committed=healingForecast(p,g.time,g)
    assert.deepEqual(preview,committed.rows.find(row=>row.key==='recoverUntil'))
    if(!dew){
      assert.equal(preview.hp,645)
      assert.equal(preview.mana,90)
    }
    const actual=liveGrants(g,120)
    near(actual.hp,committed.hp)
    near(actual.mana,committed.mana)
    assert.ok(p.mana-before[1]>committed.mana)
  }
})

test('Recovery counts the pulse on the strike tick, preserving earlier Dew grants and the real queue',()=>{
  const {g,p,at}=arena()
  g.collectDew()
  assert.ok(g.recover(p))
  at(61+1/30)
  Object.assign(p,{hp:4725,mana:576})
  const plans=structuredClone(p.healPlans)
  assert.equal(recoveryEstimate(g,62-1/30),undefined)
  const next=recoveryEstimate(g,62)
  assert.equal(next.left,1)
  assert.deepEqual(p.healPlans,plans)
  const dew=plans.find(plan=>plan.key==='dewUntil')
  assert.equal(next.hp,275-dew.health)
  // The 28 intervening mana ticks consume part of the 24 MP gap.
  near(next.mana,24-dew.mana-28*16/150)
  const actual=liveGrants(g,29)
  near(actual.mana,dew.mana+next.mana)
  assert.equal(p.hp,p.max)
  assert.equal(p.mana,p.maxMana)
})

test('a Practice cooldown reset previews a replacement channel without spending the original',()=>{
  const {g,p,at}=arena()
  assert.ok(g.recover(p))
  at(61+1/30)
  p.recoveryReady=0
  const next=recoveryEstimate(g,61+2/30)
  assert.equal(next.hp,150)
  assert.equal(recoveryEstimate(g).left,5)
  assert.equal(p.healPlans[0].left,4)
  const before=p.hp
  assert.ok(g.recover(p))
  at(61+2/30)
  assert.equal(p.hp-before,next.hp)
})

test('natural recovery reserves space in the green bar only when it precedes a queued pulse',()=>{
  for(const offset of [-1,0,1]){
    const {g,p}=arena()
    g.time=64+offset/30
    p.hp=p.max-200
    const amount=healthRegen(p)
    assert.equal(healthSegments(p,g.time).pending,0)
    assert.ok(g.recover(p))
    const plan=healingForecast(p,g.time,g)
    const natural=nextRegeneration(g)
    assert.equal(natural.at,65)
    near(natural.hp,offset===1?Math.min(50,amount):0)
    near(plan.hp,200-natural.hp)
    near(healthSegments(p,g.time).preview,plan.hp)
    const actual=liveGrants(g,32)
    near(actual.hp,plan.hp)
    assert.equal(p.hp,p.max)
    assert.equal(nextRegeneration(g),undefined)
  }
})

test('the next regen estimate uses the actual tick phase, incoming penalties and the remaining cap',()=>{
  const {g,p}=arena()
  g.time=64.99
  const at=g.time+1/30
  Object.assign(p,{wounded:at,imperil:66,defenseItems:new Set([1334]),hp:p.max*.5})
  const before=p.hp
  const projected=nextRegeneration(g)
  near(projected.at,at)
  near(projected.hp,healthRegen(p)*1.25*.65)
  assert.equal(p.hp,before)
  liveGrants(g,1)
  near(p.hp-before,projected.hp)
  near(nextRegeneration(g).at,at+5)
  p.hp=0
  assert.equal(nextRegeneration(g),undefined)
})

test('fountain recovery and hero passives can fill the cap without crediting Shared Dew',()=>{
  for(const id of [142,166,105,193]){
    const g=new Match(heroes.find(h=>h.id===id)),p=g.player
    if(id!==142)Object.assign(p,{x:50,y:50})
    Object.assign(p,{hp:p.max-50,vanguardAt:.5,spirit:10,combatUntil:0,ranks:[1,1,1]})
    startRecovery(g,p,'sharedDewUntil',{health:10,mana:0})
    const snapshot=()=>[p.hp,p.mana,p.spirit,p.vanguardAt,p.springPulseAt,g.queue.length]
    const before=snapshot()
    const plan=healingForecast(p,g.time,g)
    assert.deepEqual(snapshot(),before)
    near(plan.hp,liveGrants(g,120).hp)
    assert.ok(plan.hp<40)
  }
})

test('an off-grid cast preserves the live penalty deadline when several ticks lead into regen',()=>{
  const {g,p}=arena()
  g.time=4.701
  p.wounded=g.time+.3
  const hp=p.hp,forecast=nextRegeneration(g)
  liveGrants(g,9)
  near(p.hp-hp,forecast.hp)
})
