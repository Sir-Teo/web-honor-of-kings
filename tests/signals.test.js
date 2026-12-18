import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {activeCall,sendSignal,signalTarget} from '../web/signals.js'

function setup(){
  const g=new Match(heroes[0])
  const [p,a,b,c,d,e]=g.heroes
  for(const [i,u] of [a,b,c,d].entries())Object.assign(u,{x:40+i*2,y:60})
  return {g,p,a,b,c,d,e}
}

test('Signals select nearby teammates for one life only and rate limit replacements',()=>{
  const {g,p,a,b,c,d,e}=setup()
  assert.equal(sendSignal(g,'gather',a),true)
  assert.deepEqual([...g.call.responders.keys()],[a,b])
  for(const u of [p,c,d,e])assert.equal(activeCall(g,u),null)
  assert.equal(sendSignal(g,'attack',b),false)
  g.hurt(e,a,1e6)
  assert.equal(activeCall(g,a),null)
  g.time=7
  assert.equal(activeCall(g,b),null)
  assert.equal(sendSignal(g,'retreat',c),true)
  assert.deepEqual([...g.call.responders.keys()],[c,b,d])
})

test('Attack focuses only visible targets near the marker and never reveals them',()=>{
  const {g,a,e}=setup()
  Object.assign(e,{x:43,y:60})
  sendSignal(g,'attack',e)
  assert.equal(signalTarget(g,a,g.call),e)
  e.hiddenUntil=9
  e.x=53
  g.call.x=53
  assert.notEqual(signalTarget(g,a,g.call),e)
  assert.equal(e.hiddenUntil,9)
})

test('Assemble moves an ally, retreat reverses movement and low health overrides calls',()=>{
  const {g,a,b,c,d}=setup()
  for(const ally of [b,c,d])Object.assign(ally,ally.spawn)
  const goal={x:48,y:52},base=g.bases[0]
  g.time=100
  sendSignal(g,'gather',goal)
  const start=dist(a,goal)
  g.bot(a,.1)
  assert.ok(dist(a,goal)<start)
  g.time++
  sendSignal(g,'retreat',a)
  const before=dist(a,base)
  g.bot(a,.1)
  assert.ok(dist(a,base)<before)
  g.time++
  a.hp=1;a.lastFight=g.time
  sendSignal(g,'attack',goal)
  g.bot(a,.1)
  assert.equal(a.retreat,true)
  assert.ok(dist(a,base)<before)
})
