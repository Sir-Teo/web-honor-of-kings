import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function arena(id){
  const g=new Match(heroes.find(h=>h.id===id))
  const p=g.player,e=g.heroes[5],a=g.heroes.find(h=>h.hero.id===142)
  g.bot=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:53,y:50})
  Object.assign(a,{x:50,y:52})
  return {g,p,e,a}
}

test('Dian Wei cleanses only on successful casts and rage expires',()=>{
  const {g,p}=arena(129)
  Object.assign(p,{stun:2,slow:3,mana:0})
  assert.equal(g.cast(p,0),false)
  assert.equal(p.stun,2)
  p.mana=200
  assert.ok(g.cast(p,0))
  assert.deepEqual([p.stun,p.slow,p.rage],[0,0,3])
  assert.ok(p.range>p.hero.range)
  g.tick(6.1)
  assert.equal(p.range,p.hero.range)
})

test('Cai Yan heals the weakest hero, including herself, and protects the recipient',()=>{
  const {g,p,a,e}=arena(184)
  a.hp=100
  g.cast(p,2)
  g.tick(.1)
  assert.equal(a.hp,190)
  g.hurt(e,a,100)
  assert.equal(a.hp,115)
  a.hp=a.max;p.hp=150
  g.tick(.41)
  assert.equal(p.hp,240)
})

test('Time Flux restores actual damage after shields and time bomb detonates once on Purify',()=>{
  const {g,p,a,e}=arena(118)
  g.cast(p,1)
  a.shield=100
  g.hurt(e,a,500)
  g.tick(2.1)
  assert.equal(a.hp,a.max-300)
  e.common='cleanse'
  const hp=e.hp
  g.cast(p,0,{x:1,y:0})
  assert.equal(e.hp,hp)
  g.tick(.3)
  g.tick(.1)
  assert.equal(e.hp,hp-200)
  g.useCommon(e)
  assert.equal(e.hp,hp-775)
  g.tick(3.2)
  assert.equal(e.taken,775)
  assert.equal(e.hp,hp-775+e.hero.regen)
})

test('Kaizer armor activates after windup, blocks hits and expires on time or death',()=>{
  for(const kill of [false,true]){
    const {g,p,e}=arena(193)
    const max=p.max
    g.cast(p,2)
    g.tick(.9)
    assert.equal(p.max,max)
    g.tick(.11)
    assert.equal(p.max,max+500)
    g.hurt(e,p,200)
    assert.equal(p.hp,max+360)
    if(kill)g.hurt(e,p,10000)
    else g.tick(8.1)
    assert.equal(p.max,max)
    assert.ok(p.hp<=max)
  }
})
