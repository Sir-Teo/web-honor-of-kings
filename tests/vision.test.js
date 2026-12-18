import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {brush} from '../web/vision.js'

function duel(id=109){
  const g=new Match(heroes.find(h=>h.id===id)),[p,ally,,,,e]=g.heroes
  Object.assign(p,{x:46,y:46,ranks:[1,1,1]})
  Object.assign(e,{x:43,y:43})
  return {g,p,ally,e}
}
test('brush blocks targeted attacks until a living ally enters the same patch',()=>{
  const {g,p,ally,e}=duel()
  assert.ok(brush(e))
  assert.equal(brush(p),0)
  assert.equal(g.target(p,10),null)
  assert.equal(g.cast(p,1),false)
  assert.equal(g.concealed(e,e.team),false)
  Object.assign(ally,{x:41,y:45})
  assert.equal(g.target(p,10),e)
  ally.hp=0
  assert.equal(g.target(p,10),null)
})
test('an attack from brush reveals the attacker for one second',()=>{
  const {g,p,e}=duel()
  assert.equal(g.concealed(e,0),true)
  g.attack(e,p)
  assert.equal(g.target(p,10),e)
  g.time=1
  assert.equal(g.target(p,10),null)
})
test('blind skillshots can hit brush and scouting zones reveal later arrivals',()=>{
  const {g,p,e}=duel(152)
  Object.assign(p,{x:52,y:43})
  assert.equal(g.target(p,12).kind,'tower')
  assert.ok(g.cast(p,0,{x:-1,y:0}))
  assert.ok(e.hp<e.max)
  const second=g.heroes[6]
  Object.assign(second,{x:42,y:44})
  assert.equal(g.concealed(second,0),false)
  g.time=2.1
  assert.equal(g.concealed(e,0),true)
  assert.equal(g.concealed(second,0),true)
})
test('allied waves share distant vision without revealing invisible enemies',()=>{
  const {g,p,e}=duel()
  Object.assign(p,{x:10,y:90})
  Object.assign(e,{x:50,y:50})
  assert.ok(g.concealed(e,0))
  const m=g.add(0,'minion',{x:50,y:49},800,100,3)
  assert.equal(g.concealed(e,0),false)
  e.hiddenUntil=10
  assert.ok(g.concealed(e,0))
  e.hiddenUntil=0;m.hp=0
  assert.ok(g.concealed(e,0))
  Object.assign(e,{x:40,y:60,hiddenUntil:10})
  assert.equal(g.concealed(e,0),false)
})
