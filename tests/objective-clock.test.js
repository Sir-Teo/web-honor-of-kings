import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {nextPit,riverPhase,riverTick} from '../web/river.js'
import {campSeconds} from '../web/jungle.js'

test('fixed pit clocks follow the next actual spawn and never predict the random pit',()=>{
  const g=new Match(heroes[0]),[b,t]=g.bosses
  g.time=212.2
  assert.equal(nextPit(g,b).seconds,28)
  g.time=240
  riverTick(g,b,0)
  assert.equal(nextPit(g,b),null)
  g.time=589.8
  b.hp=0;b.deadUntil=790
  assert.equal(nextPit(g,b).name,'Shadow Overlord')
  assert.equal(nextPit(g,b).seconds,11)
  t.deadUntil=600
  assert.equal(nextPit(g,t).icon,'tyrant-dark')
  g.time=600
  riverTick(g,b,0)
  assert.equal(nextPit(g,b),null)
  g.time=1192
  b.hp=0;b.deadUntil=1200
  assert.equal(nextPit(g,b),null)
  g.time=1200
  riverPhase(g)
  g.storm.deadUntil=1380
  assert.equal(nextPit(g,g.storm),null)
})

test('golem timers require a witnessed death after the public opening spawn',()=>{
  const g=new Match(heroes[0]),b=g.camps[0]
  assert.equal(campSeconds(g,b),30)
  g.time=30;g.golem(b,0)
  assert.equal(campSeconds(g,b),0)
  g.hurt(g.heroes[5],b,1e6)
  g.scout(g.player,b,5,1)
  assert.equal(campSeconds(g,b),0)
  g.time=120;g.golem(b,0)
  Object.assign(g.player,b.spawn)
  g.hurt(g.player,b,1e6)
  g.time+=2.1
  assert.equal(campSeconds(g,b),88)
})

test('a wild pack clock requires vision of the last kill',()=>{
  for(const visible of [false,true]){
    const g=new Match(heroes[0]),[a,b]=g.camps.find(m=>m.buff==='cheetah').wild.pack
    g.time=30
    for(const m of [a,b])g.golem(m,0)
    Object.assign(g.player,a.spawn)
    g.hurt(g.player,a,1e6)
    assert.equal(campSeconds(g,a),0)
    if(!visible)Object.assign(g.player,g.player.spawn)
    g.hurt(g.heroes[5],b,1e6)
    assert.equal(campSeconds(g,a),visible?70:0)
    assert.equal(campSeconds(g,b),0)
  }
})
