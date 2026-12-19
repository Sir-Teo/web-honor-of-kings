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

test('holding hero attack never paints a minion hover as a valid target',()=>{
  const g=new Match(heroes[0])
  const creep=g.add(1,'minion',g.player,500,10,2)
  Object.assign(g.input,{attackMode:'hero',hover:creep})
  assert.equal(targetMarker(g),undefined)
  g.input.hover=g.heroes[5]
  assert.equal(targetMarker(g).target,g.heroes[5])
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

test('a minion tap keeps its own ring through windup alongside a portrait lock',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:52,y:50})
  const creep=g.add(1,'minion',{x:49,y:50},500,10,2)
  assert.ok(g.lockHero(e))
  Object.assign(g.input,{attack:true,attackMode:'minion'})
  g.playerActions(1/30)
  const marker=()=>targetMarker(g,g.lockedTarget())
  assert.equal(marker().target,e)
  assert.equal(marker().mode,'precise')
  assert.equal(marker().engagement.target,creep)
  assert.equal(marker().engagement.style,'Minion')
  assert.equal(marker().engagement.mode,'normal')
  Object.assign(g.input,{attack:false,attackMode:null,focus:null})
  assert.equal(marker().engagement.target,creep)
  assert.equal(targetMarker(g,e,e).engagement,undefined)
  g.input.precision={target:creep}
  assert.equal(marker().engagement,undefined)
  g.input.precision=null
  g.time=.36
  assert.equal(marker().engagement,undefined)
  assert.equal(marker().target,e)
})

test('attack-move can mark an alternate target without duplicating a lock or leaking fog',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5],other=g.heroes[6]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:57,y:50})
  Object.assign(other,{x:51,y:50})
  assert.ok(g.lockHero(e))
  g.order({x:55,y:50},null,false,true)
  g.playerActions(1/30)
  const marker=()=>targetMarker(g,g.lockedTarget())
  assert.equal(marker().engagement.target,other)
  other.hiddenUntil=10
  assert.equal(marker().engagement,undefined)
  other.hiddenUntil=0
  g.input.focus=null
  assert.ok(g.lockHero(other))
  assert.ok(g.lockHero(e))
  assert.equal(marker().engagement,undefined)
  g.input.focus=e
  assert.equal(marker().engagement,undefined)
})

test('attack-move preview preserves a distant lock, tracks reach and excludes fog and idle camps',()=>{
  const g=new Match(heroes[0]),p=g.player,lock=g.heroes[5],near=g.heroes[6],camp=g.camps[0]
  Object.assign(p,{x:50,y:50})
  Object.assign(lock,{x:56,y:50})
  Object.assign(near,{x:52,y:50})
  Object.assign(camp,{x:51,y:50,hp:camp.max,aggro:null})
  assert.ok(g.lockHero(lock))
  g.input.hover=camp
  function preview(){
    g.input.movePreview=g.attackMoveScan()
    return targetMarker(g,g.lockedTarget())
  }
  assert.equal(preview().target,near)
  assert.equal(preview().mode,'precise')
  assert.equal(g.input.movePreview.range,p.range)
  p.empowered=g.time+1
  assert.equal(preview().target,lock)
  assert.equal(g.input.movePreview.range,7)
  g.time+=2
  near.hiddenUntil=g.time+2
  assert.equal(preview(),undefined)
  assert.equal(g.lockedTarget(),lock)
  assert.ok(!g.input.order&&!p.lastStrike)
  camp.aggro=p
  const first=preview().target
  assert.equal(first,camp)
  g.input.movePreview=null
  assert.equal(targetMarker(g,g.lockedTarget()).target,lock)
  g.order({x:54,y:50},null,false,true)
  g.playerActions(1/30)
  assert.equal(g.input.focus,first)
  assert.equal(p.lastStrike.target,first)
})
