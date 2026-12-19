import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {targetMarker} from '../web/target-rings.js'

test('a tap keeps its marker briefly after release and stop clears it immediately',()=>{
  const g=new Match(heroes[0]),u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50})
  Object.assign(v,{x:52,y:50})
  g.attack(u,v)
  g.tick(.1)
  assert.equal(targetMarker(g).target,v)
  assert.equal(targetMarker(g).mode,'normal')
  g.tick(.26)
  assert.equal(targetMarker(g),undefined)
  g.time=2
  g.attack(u,v)
  assert.equal(targetMarker(g).target,v)
  g.stopAttacks()
  assert.equal(targetMarker(g),undefined)
})

test('a precision drag supersedes a lock and never falls through to a different target',()=>{
  const g=new Match(heroes[0]),v=g.heroes[5],tower=g.defenses.find(d=>d.team&&d.tier===3)
  g.input.hover=v
  assert.equal(targetMarker(g,tower).target,tower)
  g.input.precision={target:v}
  assert.equal(targetMarker(g,tower).target,v)
  assert.equal(targetMarker(g,tower).mode,'precise')
  g.input.precision.target=null
  assert.equal(targetMarker(g,tower),undefined)
  g.input.precision=null
  g.input.hover=null
  g.player.lastStrike={target:v,life:v.life,until:1}
  v.life++
  assert.equal(targetMarker(g),undefined)
})
