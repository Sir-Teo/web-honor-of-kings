import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {activeCall,liveCall,mapSignal,sendSignal,signalTarget,trackCall} from '../web/signals.js'

function setup(){
  const g=new Match(heroes[0])
  const j=g.heroes.find(h=>!h.team&&h.hero.lane==='Jungle')
  return {g,j,b:g.camps[0]}
}

test('golem countdown calls become attacks on sight and Smite the called camp',()=>{
  const {g,b,j}=setup()
  Object.assign(j,{x:b.x+6,y:b.y})
  g.time=14
  assert.notEqual(mapSignal(g,b).objective,b)
  g.time=15
  assert.ok(sendSignal(g,'auto',b.spawn))
  assert.equal(g.call.label,'Assemble · Azure Golem in 15s')
  assert.equal(activeCall(g,j),g.call)
  assert.equal(signalTarget(g,j,g.call),null)
  g.time=30
  g.golem(b,0)
  trackCall(g)
  assert.equal(g.call.label,'Attack Azure Golem')
  assert.equal(signalTarget(g,j,g.call),b)
  b.hp=1200
  g.bot(j,.03)
  assert.equal(b.hp,0)
  assert.ok(j.commonReady>g.time)
  assert.ok(j.azure>g.time)
  assert.equal(liveCall(g),false)
  g.time=b.deadUntil-10
  assert.equal(mapSignal(g,b.spawn).pit.seconds,10)
})

test('attack calls follow a moving golem, expire on lost sight or reset and never resume',()=>{
  for(const reason of ['fog','reset']){
    const {g,j}=setup(),camp=g.camps[3]
    g.time=120
    g.golem(camp,0)
    Object.assign(j,{x:camp.x+3,y:camp.y})
    assert.ok(sendSignal(g,'auto',camp))
    assert.equal(g.call.label,'Attack Crimson Golem')
    camp.x++
    trackCall(g)
    assert.equal(g.call.x,camp.x)
    if(reason==='fog')Object.assign(j,j.spawn)
    else camp.returning=true
    trackCall(g)
    assert.equal(liveCall(g),false)
    Object.assign(j,{x:camp.x+3,y:camp.y})
    camp.returning=false
    assert.equal(activeCall(g,j),null)
  }
})

test('neither an unseen clear nor a hidden living golem gives an attack or spawn signal',()=>{
  const {g,b}=setup()
  g.time=120
  g.golem(b,0)
  const hidden=mapSignal(g,b.spawn)
  assert.equal(hidden.type,'caution')
  Object.assign(b,{hp:0,deadUntil:130,defeat:{visible:false}})
  assert.deepEqual(mapSignal(g,b.spawn),hidden)
})
