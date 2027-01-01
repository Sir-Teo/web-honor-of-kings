import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingHits,projectIncoming} from '../web/team-aid.js'
import {statusList} from '../web/status-list.js'
import {clearSlows,slowed} from '../web/traits.js'
import {directShot,releasedSlows} from '../web/lane-projectiles.js'
import {followShot} from '../web/march-preview.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

function fight(tempest=false){
  const g=new Match(heroes.find(h=>h.id===166)),p=g.player
  g.time=400
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.vanguards[1]=1
  g.tempestWaves[1]=tempest
  g.spawnWave()
  const a=g.units.find(u=>u.vanguard)
  Object.assign(a,{x:44,y:50})
  Object.assign(p,{x:50,y:50,vanguardAt:402})
  const step=n=>{while(n-->0)g.tick(1/30)}
  return {g,p,a,step}
}

test('both replacement waves target the center and hit on tick 19, after the last defensive input',()=>{
  for(const tempest of [false,true]){
    const {g,p,a,step}=fight(tempest)
    g.attack(a,p)
    const s=a.windup
    assert.equal(s.release,400.205)
    assert.equal(s.expires,402.205)
    assert.equal(s.speed,15)
    assert.equal(s.hitRadius,0)
    const follow=followShot(s,p),hp=p.hp
    let arrival
    directShot(g,s,n=>arrival=n)
    assert.equal(arrival,19)
    for(let i=1;i<19;i++)assert.equal(follow(400+i/30),undefined)
    assert.equal(follow(400+19/30),'hit')
    assert.equal(a.windup,s)
    step(8)
    assert.equal(s.flightDistance,6)
    assert.equal(incomingHits(g,p,true).find(h=>h.source===s).at,400+19/30)
    step(10)
    assert.equal(p.hp,hp)
    assert.equal(s.done,undefined)
    step(1)
    assert.equal(p.hp,hp-s.damage)
    assert.ok(s.done)
  }
})

test('a released fireball survives the shooter but drops a target that outruns its motion',()=>{
  const {g,p,a,step}=fight()
  g.attack(a,p)
  const s=a.windup
  step(8)
  a.hp=0
  p.x=88
  const before=p.hp
  let arrival
  directShot(g,s,n=>arrival=n)
  assert.equal(arrival,undefined)
  step(58)
  assert.ok(g.shots.includes(s))
  step(1)
  assert.ok(!g.shots.includes(s))
  assert.equal(p.hp,before)
  assert.ok(!slowed(p,g.time))
})

test('movement after a Vanguard hit retimes the following shot unless the target resists the slow',()=>{
  for(const immune of [false,true]){
    const {g,p,a,step}=fight()
    g.attack(a,p)
    const s=a.windup
    step(8)
    const second={...s,x:s.x-4}
    g.shots.push(second)
    g.input.move.x=1
    if(immune)p.indomitable=402
    const end=immune?33:31
    const hits=incomingHits(g,p,true)
    assert.deepEqual(hits.map(h=>h.at),[400+22/30,400+end/30])
    assert.ok(!p.vanguardSlow)
    step(13)
    assert.ok(!s.done)
    step(1)
    assert.ok(s.done)
    assert.equal(slowed(p,g.time),!immune)
    step(end-23)
    assert.ok(!second.done)
    step(1)
    assert.ok(second.done)
  }
})

test('Vanguard slow respects resistance, leaves longer controls intact and can be cleansed',()=>{
  const {g,p,a,step}=fight()
  p.boots=1422
  p.slow=403
  const speed=g.walkSpeed(p)
  g.attack(a,p)
  step(19)
  const badge=statusList(g).find(e=>e.key==='vanguardSlow')
  assert.ok(badge.negative)
  assert.equal(badge.label,'Slow −45% · 0.8s')
  assert.equal(badge.end,g.time+.75)
  assert.equal(g.walkSpeed(p),speed)
  assert.equal(p.slow,403)
  clearSlows(p)
  assert.ok(!statusList(g).some(e=>e.key==='vanguardSlow'))
  assert.ok(g.walkSpeed(p)>speed)
})

test('the incoming damage preview applies Holy Vanguard at the right strength between two fireballs',()=>{
  for(const immune of [false,true]){
    const {g,p,a,step}=fight()
    p.hp=2200
    p.vanguardAt=400.8
    if(immune)p.indomitable=402
    g.attack(a,p)
    const s=a.windup
    step(8)
    g.shots.push({...s,x:s.x-4})
    const hits=incomingHits(g,p,true)
    const forecast=projectIncoming(g,p,hits)
    assert.equal(forecast.length,2)
    assert.ok(!p.vanguardSlow)
    assert.equal(forecast[1].hp,2200-2*s.damage+(immune?100:200))
    step(19)
    assert.equal(forecast[1].hp,p.hp)
  }
})

test('a fireball slows a projected soldier at contact without mutating the live one',()=>{
  const {g,p,a,step}=fight()
  const m=g.add(0,'minion',p,1500,0,1)
  g.attack(a,m)
  step(8)
  const copy={...m},advance=releasedSlows(g,m,copy,1)
  for(let i=9;i<19;i++)advance(400+i/30)
  assert.ok(!copy.vanguardSlow)
  advance(400+19/30)
  assert.ok(!m.vanguardSlow)
  assert.equal(copy.vanguardSlow,401+19/30)
  step(11)
  assert.equal(m.vanguardSlow,copy.vanguardSlow)
})

test('replay seeks recover Vanguard flight, contact and cleanse in either direction',()=>{
  const {g,p,a,step}=fight()
  beginRecording(g)
  g.attack(a,p)
  for(let i=1;i<=32;i++){
    step(1)
    if(i===26)clearSlows(p)
    captureFrame(g,true)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const i of [22,11,28,3,22]){
    seek(400+i/30,0,0)
    assert.equal(game.shots.some(s=>s.laneType==='vanguard'&&s.flightDistance===6),i===11)
    assert.equal(game.heroes[0].vanguardSlow>game.time,i===22)
  }
})
