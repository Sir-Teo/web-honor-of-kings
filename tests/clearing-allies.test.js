import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {allyAssignment} from '../web/allies.js'
import {sendSignal,trackCall,waveReply} from '../web/signals.js'

function scene(lane=1){
  const g=new Match(heroes[0]),[p,u,other]=g.heroes
  g.time=90
  g.spawnWave()
  for(const h of g.heroes.slice(1,5))Object.assign(h,{x:80,y:15})
  Object.assign(u,{x:41,y:59})
  const squad=g.units.filter(m=>m.kind==='minion'&&m.team===1&&m.lane===lane)
  for(const m of squad)Object.assign(m,{x:50,y:50})
  g.concealed=m=>!!m.unseen
  return {g,p,u,other,squad}
}

test('Clear wave portraits show individual estimates and update on arrival after the reply fades',()=>{
  const {g,u,other,squad}=scene()
  Object.assign(other,{x:51,y:50})
  assert.ok(sendSignal(g,'wave',squad[0]))
  assert.equal(g.call.label,'Clear Mid Lane wave')
  const trip=allyAssignment(g,u)
  assert.equal(trip.call,g.call)
  assert.equal(trip.status,'Walking ~2s')
  assert.equal(trip.peek,'Mid wave ~2s')
  assert.ok(waveReply(g).text.includes(u.hero.name+' ~2s'))
  assert.equal(allyAssignment(g,other).peek,'Mid in range')
  assert.equal(allyAssignment(g,g.heroes[3]),undefined)
  g.time+=3
  Object.assign(u,{x:49,y:50})
  trackCall(g)
  assert.equal(waveReply(g),undefined)
  assert.equal(allyAssignment(g,u).status,'in range')
  assert.equal(allyAssignment(g,u).peek,'Mid in range')
  g.time=g.call.until
  assert.equal(allyAssignment(g,u),undefined)
})

test('the held peek follows only the remaining visible troops of a Clear wave call',()=>{
  const {g,u,squad}=scene(2)
  const [first,next]=squad
  for(const m of squad.slice(2))m.unseen=true
  assert.ok(sendSignal(g,'wave',first))
  assert.equal(allyAssignment(g,u).peek,'Farm wave ~2s')
  first.unseen=true
  Object.assign(next,{x:u.x+1,y:u.y})
  trackCall(g)
  assert.equal(g.call.waveTarget,next)
  assert.equal(allyAssignment(g,u).peek,'Farm in range')
  next.unseen=true
  assert.equal(allyAssignment(g,u),undefined)
  trackCall(g)
  for(const m of squad)m.unseen=false
  assert.equal(allyAssignment(g,u),undefined)
})

test('a Clear wave estimate follows a replacement and disappears on switching to Hold wave',()=>{
  const {g,p,u,other,squad}=scene(0)
  Object.assign(g.heroes[3],{x:49,y:50})
  Object.assign(other,{x:36,y:64})
  assert.ok(sendSignal(g,'wave',squad[0]))
  assert.equal(allyAssignment(g,u).peek,'Clash wave ~2s')
  assert.equal(allyAssignment(g,other),undefined)
  u.recall=g.time+7
  Object.assign(other,{x:51,y:50})
  assert.equal(allyAssignment(g,u),undefined)
  trackCall(g)
  assert.equal(allyAssignment(g,other).peek,'Clash in range')
  g.time++
  Object.assign(p,{x:30,y:50})
  assert.ok(sendSignal(g,'holdWave',squad[0]))
  assert.equal(allyAssignment(g,other),undefined)
  other.cd.fill(100)
  g.bot(other,1/30)
  assert.deepEqual(allyAssignment(g,other),{call:g.call})
})
