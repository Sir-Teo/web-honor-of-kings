import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {purchase,indexOf} from '../web/equipment.js'
import {respawnReadout} from '../web/respawn-hud.js'
import {respawnClock} from '../web/respawn.js'

function setup(revive=true){
  const g=new Match(heroes.find(h=>h.id===166)),p=g.player,e=g.heroes[5],ally=g.heroes[1]
  g.time=91
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:50,y:50,gold:10000})
  Object.assign(e,{x:52,y:50})
  if(revive)assert.ok(purchase(p,indexOf(1337)))
  g.hurt(e,p,1e6,false,true)
  assert.equal(!!p.sanctuary,revive)
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,p,e,ally,step}
}

test('personal return timer rounds up to each tenth without expiring early',()=>{
  const {g,p,step}=setup(false)
  assert.equal(respawnClock(p,g.time),'11s')
  assert.equal(respawnReadout(g).remaining,1)
  g.time=p.deadUntil-3-1/30
  assert.equal(respawnClock(p,g.time),'4s')
  step(1)
  assert.equal(respawnReadout(g).text,'Respawn in 3.0s')
  step(87)
  assert.equal(respawnClock(p,g.time),'0.1s')
  step(2)
  assert.equal(respawnReadout(g).text,'Respawn in 0.1s')
  step(1)
  assert.equal(respawnReadout(g),undefined)
  assert.equal(p.x,p.spawn.x)
})

test('an in-place revival shows the saved restore amount until the actual return',()=>{
  const {g,p,step}=setup()
  assert.equal(respawnReadout(g).text,'Reviving here in 2.0s\n+2,000 HP · In fog')
  step(30)
  assert.equal(respawnReadout(g).remaining,.5)
  p.level++
  assert.equal(respawnReadout(g).text,'Reviving here in 1.0s\n+2,000 HP · In fog')
  const max=p.max
  p.max=1550
  assert.match(respawnReadout(g).text,/\+1,550 HP/)
  p.max=max
  step(29)
  assert.match(respawnReadout(g).text,/in 0.1s/)
  step(1)
  assert.ok(p.hp>=2000)
  assert.equal(p.revivedAt.time,93)
  assert.equal(respawnReadout(g),undefined)
})

test('revival risk uses team sight, respects stealth and never counts a fallen enemy',()=>{
  const {g,e,ally}=setup()
  const fog=respawnReadout(g)
  assert.equal(fog.danger,true)
  e.x=80
  assert.deepEqual(respawnReadout(g),fog)
  Object.assign(ally,{x:48,y:50})
  const clear=respawnReadout(g)
  assert.equal(clear.danger,false)
  Object.assign(e,{x:52,hiddenUntil:95,revealed:0,exposed:0})
  assert.deepEqual(respawnReadout(g),clear)
  e.hiddenUntil=0
  assert.match(respawnReadout(g).text,/1 visible enemy$/)
  Object.assign(g.heroes[6],{x:52,y:50})
  assert.match(respawnReadout(g).text,/2 visible enemies$/)
  e.hp=0
  assert.match(respawnReadout(g).text,/1 visible enemy$/)
})

test('a live defense covering the saved point takes priority over nearby heroes',()=>{
  const {g,p,ally}=setup()
  Object.assign(ally,{x:48,y:50})
  const tower=g.defenses.find(d=>d.team!==p.team&&d.kind==='tower')
  Object.assign(tower,{x:51,y:50})
  Object.assign(p,{x:10,y:90})
  assert.match(respawnReadout(g).text,/Tower range$/)
  tower.hp=0
  assert.match(respawnReadout(g).text,/1 visible enemy$/)
  for(const key of ['replay','botPlayer','winner']){
    const original=g[key]
    g[key]=key==='winner'?0:true
    assert.equal(respawnReadout(g),undefined)
    g[key]=original
  }
})
