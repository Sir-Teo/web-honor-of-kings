import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {awaken,awakeningStatus,stormTick,stormCapacity,boltRange} from '../web/awakening.js'
import {practiceAwakening} from '../web/practice.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

function arena(){
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  g.time=1200+1/30
  awaken(p,g.time)
  return {g,p,e}
}

test('no idle lockout, hidden strikes or early pulses at the range boundary',()=>{
  const {g,p,e}=arena()
  Object.assign(e,{x:p.x+boltRange,y:p.y,hiddenUntil:g.time+20})
  const hp=e.hp
  assert.ok(g.concealed(e,p.team))
  stormTick(g,p)
  assert.equal(e.hp,hp)
  assert.equal(awakeningStatus(p,g.time).bolt,'Ready')
  e.hiddenUntil=0
  e.revealed=g.time+20
  e.x+=.001
  stormTick(g,p)
  assert.equal(e.hp,hp)
  e.x=p.x+boltRange
  g.time=1200+2/30
  stormTick(g,p)
  assert.equal(e.hp,hp-e.max*.05)
  assert.equal(awakeningStatus(p,g.time).bolt,'In 3.0s')
  const remaining=e.hp
  g.time=1203+1/30
  stormTick(g,p)
  assert.equal(e.hp,remaining)
  assert.equal(awakeningStatus(p,g.time).bolt,'In 0.1s')
  g.time=1203+2/30
  stormTick(g,p)
  assert.equal(e.hp,remaining-e.max*.05)
})

test('teleport protection blocks both Storm damage and its slow, other targets still get hit',()=>{
  const {g,p,e}=arena()
  Object.assign(e,{x:51,y:50,teleportGuards:1})
  const hp=e.hp,slow=e.slow
  const m=g.add(1,'minion',{x:52,y:50},1000,0,1)
  stormTick(g,p)
  assert.equal(e.hp,hp)
  assert.equal(e.slow,slow)
  assert.equal(m.hp,800)
  assert.ok(m.slow>g.time)
})

test('the shield countdown restarts on damage in either direction and refills at current growth',()=>{
  const {g,p,e}=arena()
  const initial=p.stormShield
  g.time=1225
  g.hurt(e,p,100,false,true)
  assert.equal(awakeningStatus(p,g.time).shield,(initial-100)+' HP · Refill in 5.0s')
  g.time=1229+1/30
  g.hurt(p,e,15)
  g.time=1234
  stormTick(g,p)
  assert.equal(p.stormShield,initial-100)
  assert.match(statusList(g).find(r=>r.key==='stormUntil').detail,/Refill in 0.1s/)
  g.time=1234+1/30
  stormTick(g,p)
  assert.equal(p.stormShield,Math.round(.215*p.max))
  assert.equal(p.refreshStorm,0)
  assert.equal(stormCapacity(p,3000),Math.round(.5*p.max))
})

test('a cooldown ending at the expiry cannot promise another strike or refill',()=>{
  const {g,p,e}=arena()
  const end=p.stormUntil
  Object.assign(e,{x:51,y:50})
  g.time=end-3
  g.hurt(e,p,200,false,true)
  stormTick(g,p)
  const hp=e.hp,status=awakeningStatus(p,g.time)
  assert.equal(status.bolt,'No more strikes')
  assert.match(status.shield,/No refill/)
  g.time=end
  stormTick(g,p)
  assert.equal(e.hp,hp)
  assert.equal(awakeningStatus(p,end),null)
  assert.deepEqual([p.stormShield,p.refreshStorm,p.stormBolt,p.stormUntil],[0,0,0,0])
})

test('one Tempest Vanguard cannot reset disruption by alternating towers',()=>{
  const {g}=arena()
  const dragon=Object.assign(g.add(0,'minion',{x:50,y:50},8000,100,8),{tempest:true})
  const [a,b]=g.defenses.filter(v=>v.team===1&&v.tier===3)
  g.hurt(dragon,a,200)
  const end=a.stun
  g.time+=2
  g.hurt(dragon,b,200)
  assert.ok(b.stun>end)
  g.time=end+1
  g.hurt(dragon,a,200)
  assert.equal(a.stun,end)
})

test('the practice reward is personal and does not move the player, reset the river or give gold',()=>{
  const g=new Match(heroes[0],{},null,heroes,null,'Standard',null,heroes[1]),p=g.player
  const state=()=>[g.time,p.x,p.y,p.gold,g.wave,g.practice.river,g.storm.deadUntil,g.storm.hp,
    g.objectives.length,g.vanguards.slice(),g.tempestWaves.slice()]
  const before=state()
  assert.equal(practiceAwakening(new Match(heroes[0])),false)
  p.stun=1
  assert.equal(practiceAwakening(g),false)
  p.stun=0
  assert.equal(practiceAwakening(g),true)
  assert.equal(p.stormUntil,90)
  assert.equal(g.heroes[1].stormUntil,undefined)
  assert.equal(practiceAwakening(g),false)
  assert.deepEqual(state(),before)
})

test('the recorded cooldown follows each strike through forward and backward field seeks',()=>{
  const {g,p,e}=arena()
  beginRecording(g)
  const ready=p.stormBolt
  Object.assign(e,{x:52,y:50})
  for(const t of [1201,1204,1207]){
    g.time=t
    stormTick(g,p)
    captureFrame(g)
  }
  const track=structuredClone(finishRecording(g)),{game,seek}=fieldPlayback(g,track.field)
  for(const [t,bolt] of [[1207,1210],[1206,1207],[1201,1204],[1200.9,ready],[1204,1207]]){
    seek(t,0)
    assert.equal(game.player.stormBolt,bolt)
    assert.equal(game.player.stormShield,p.stormShield)
  }
})
