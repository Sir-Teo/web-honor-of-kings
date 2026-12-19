import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {allyState} from '../web/allies.js'
import {respawnDelay,respawnProgress,respawnSeconds} from '../web/respawn.js'
import {scoreSignal} from '../web/score-signals.js'

test('5v5 respawns grow with the match clock from eight seconds to one minute',()=>{
  for(const [time,delay] of [[0,8],[29.99,8],[30,8.9],[60,9.9],[239,16.6],[240,20],
    [600,29.8],[1200,46],[1259,46],[1260,47],[2100,60],[7200,60]])
    assert.equal(respawnDelay(time),delay,'defeat at '+time)
  for(let t=1;t<=2160;t++)assert.ok(respawnDelay(t)>=respawnDelay(t-1))
})

test('a fractional tick cannot add an extra second to the HUD, portraits or signals',()=>{
  const g=new Match(heroes[0]),p=g.player
  g.time=60
  g.hurt(g.heroes[5],p,1e6)
  g.time=60.9-1e-12
  assert.equal(respawnSeconds(p.deadUntil,g.time),9)
  assert.equal(allyState(g,p).seconds,9)
  assert.ok(scoreSignal(g,p,'hero'))
  assert.match(g.scoreMessage.text,/Reviving in 9s/)
  assert.equal(respawnSeconds(p.deadUntil,p.deadUntil-1e-12),0)
  assert.equal(respawnSeconds(p.deadUntil,p.deadUntil-.001),1)
})

test('a death just before a threshold keeps its deadline through level-ups and signals',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.time=239
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.hurt(e,p,1e6)
  assert.equal(p.deadUntil,255.6)
  assert.equal(respawnProgress(p,g.time),1)
  p.xp=10000
  g.tick(1)
  assert.ok(p.level>1)
  assert.equal(allyState(g,p).seconds,16)
  assert.ok(scoreSignal(g,p,'hero'))
  assert.match(g.scoreMessage.text,/Reviving in 16s/)
  assert.ok(Math.abs(respawnProgress(p,247.3)-.5)<1e-6)
  g.time=255.5
  g.tick(.09)
  assert.equal(p.hp,0)
  g.tick(.01)
  assert.equal(p.hp,p.max)
  assert.equal(dist(p,p.spawn),0)
  assert.equal(respawnProgress(p,g.time),0)
})

test('both teams share the same delay regardless of level, while practice stays short',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.time=1200
  e.level=15
  g.hurt(e,p,1e6)
  g.hurt(g.heroes[1],e,1e6)
  assert.equal(p.deadUntil,1246)
  assert.equal(e.deadUntil,p.deadUntil)
  const training=new Match(heroes[0],{},null,heroes,null,null,null,heroes[1])
  training.time=1200
  training.hurt(training.heroes[1],training.player,1e6)
  assert.equal(training.player.deadUntil,1206+training.player.level)
})
