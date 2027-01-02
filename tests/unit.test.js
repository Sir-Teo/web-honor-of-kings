import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {tickRate} from '../web/match-clock.js'
import {createUnit,fork,sameUnit,undeclared} from '../web/unit.js'

test('a fork holds every field of a unit and never writes back',()=>{
  const u=new Match(heroes[0]).player
  u.fieldFromALaterPatch=7
  const copy=fork(u)
  assert.equal(copy.constructor,u.constructor)
  assert.deepEqual(Object.keys(copy),Object.keys(u))
  for(const key of Object.keys(u))if(key!=='forkedFrom')assert.ok(Object.is(copy[key],u[key]),key)
  const {x,hp}=u
  copy.x=x+1
  copy.hp=0
  assert.deepEqual([u.x,u.hp],[x,hp])
  assert.equal(Object.getPrototypeOf(copy),Object.getPrototypeOf(u),'A live unit must not become a prototype')
})

test('marks and auras recognize a hero through any number of forks',()=>{
  const [u,ally]=new Match(heroes[0]).heroes
  for(const copy of [u,fork(u),fork(fork(u)),Object.create(fork(u)),Object.create(u)]){
    assert.ok(sameUnit(u,copy))
    assert.ok(!sameUnit(ally,copy))
  }
})

test('plain stand-ins can still be forked',()=>{
  const actor={x:1,hero:{id:166}},copy=fork(actor)
  copy.x=2
  assert.equal(actor.x,1)
  assert.equal(copy.hero,actor.hero)
})

test('each unit family starts on one layout',()=>{
  for(const kind of ['hero','minion','tower','base','golem','wild','boss'])
    assert.deepEqual(undeclared(createUnit({kind})),[],kind)
})

// A field missing from web/unit.js still works but slows down every read
// of every unit. Add the names listed by a failure to the matching class.
test('a full fight adds no undeclared field to any unit',()=>{
  for(const pick of [heroes[0],heroes[9]]){
    const game=new Match(pick),late=new Set()
    game.playerActions=dt=>game.bot(game.player,dt)
    for(let i=0;i<150*tickRate;i++){
      game.tick(1/tickRate)
      for(const u of game.units)for(const key of undeclared(u))late.add(u.kind+'.'+key)
    }
    assert.deepEqual([...late],[])
  }
})
