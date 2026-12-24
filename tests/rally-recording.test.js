import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {sendSignal,trackCall} from '../web/signals.js'
import {signalRecorder} from '../web/signal-recording.js'
import {rallyAt,rallyEvent} from '../web/rally-recording.js'
import {rallyRole} from '../web/rally-review.js'
import {riverTick} from '../web/river.js'

function setup(){
  const g=new Match(heroes[0]),b=g.camps[0],[,a,c,,j,e]=g.heroes
  Object.assign(j,b.spawn)
  Object.assign(a,{x:b.x+3,y:b.y+1})
  Object.assign(c,{x:b.x+6,y:b.y})
  g.time=30
  g.golem(b,0)
  const recorder=signalRecorder(g)
  const step=t=>{
    g.time=t
    trackCall(g)
    recorder.capture()
  }
  function finish(){
    const recording=structuredClone(recorder.finish())
    assert.equal(g.recordObjective,undefined)
    assert.equal(g.recordSignal,undefined)
    return recording
  }
  return {g,b,a,c,j,e,step,finish}
}

test('An objective replay tracks spell readiness and substitutions without duplicating call or movement events',()=>{
  const {g,b,a,j,step,finish}=setup()
  j.commonReady=32
  assert.ok(sendSignal(g,'objective',b))
  for(let i=0;i<24;i++)step(30+i/30)
  a.retreat=true
  step(30.8)
  step(31)
  step(32)
  j.silence=33
  step(32.1)
  j.silence=0
  step(32.2)
  assert.ok(sendSignal(g,'missing',g.player))
  step(32.3)
  j.life++
  step(33)
  const track=finish()
  assert.equal(track.events.length,2)
  assert.equal(track.events[1].rally,undefined)
  assert.equal(track.orders.length,2)
  assert.equal(track.rallies[0].roles.length,7*4)
  const role=(t,i)=>rallyRole(rallyAt(track,t),i)
  assert.equal(role(33,4),undefined)
  assert.equal(role(33,2).icon,'attack')
  assert.equal(role(32.3,4).icon,'smite')
  assert.match(role(32.15,4).text,/Locked/)
  assert.equal(role(32,4).icon,'smite')
  assert.match(role(31,4).text,/Smite · 1s/)
  assert.equal(role(30.8,2).icon,'guard')
  assert.equal(role(30.8,1),undefined)
  assert.equal(role(30.79,1).text,'Guarding Azure Golem')
  assert.match(role(30,4).text,/Smite · 2s/)
  assert.equal(role(29.99,4),undefined)
})

test('The camera follows the original marker and ends on the exact visible Smite hit',()=>{
  const {g,b,j,step,finish}=setup()
  const x=b.x
  assert.ok(sendSignal(g,'objective',b))
  b.x+=1
  step(30.5)
  g.time=31
  b.hp=1000
  assert.ok(g.useCommon(j,{smiteUnit:b}))
  step(31)
  const track=finish()
  const {camera,finish:hit}=rallyEvent(track,track.events[0],g.heroes)
  assert.deepEqual(hit,{at:31,by:4,cause:'Smite',x:x+1,y:b.y})
  assert.equal(rallyAt(track,31),undefined)
  assert.equal(camera(33),undefined)
  assert.equal(camera(32.999).x,x+1)
  assert.equal(camera(31).x,x+1)
  assert.equal(camera(30.5).x,x+1)
  assert.equal(camera(30.49).x,x)
  assert.equal(camera(29.9),undefined)
})

test('Vision loss, a reset, an expired or replaced order and a new life never award an earlier rally',()=>{
  for(const reason of ['lost','unseen','reset','expired','canceled','life','other']){
    const {g,b,e,step,finish}=setup()
    assert.ok(sendSignal(g,'objective',b))
    g.time=31
    if(reason==='lost'){
      g.concealed=u=>u===b
      step(31)
      g.concealed=()=>false
    }
    if(reason==='unseen')g.concealed=u=>u===b
    if(reason==='reset'){
      b.returning=true
      step(31)
      b.returning=false
    }
    if(reason==='expired')g.time=37
    if(reason==='canceled')assert.ok(sendSignal(g,'retreat',g.player))
    if(reason==='life')b.life++
    const target=reason==='other'?g.camps[1]:b
    if(target!==b)g.golem(target,0)
    Object.assign(e,target.spawn)
    g.hurt(e,target,1e6,false,true)
    assert.equal(target.hp,0)
    step(g.time)
    const track=finish()
    assert.equal(track.rallies[0].finish,undefined,reason)
    assert.equal(rallyEvent(track,track.events[0],g.heroes).finish,null)
  }
})

test('A visible enemy last hit records its own slot even when two team calls target identical coordinates',()=>{
  const {g,b,e,step,finish}=setup()
  Object.assign(e,b.spawn)
  assert.ok(sendSignal(g,'objective',b))
  step(31)
  assert.ok(sendSignal(g,'objective',b))
  g.time=32
  g.hurt(e,b,1e6,false,true)
  step(32)
  const track=finish()
  assert.equal(track.rallies.length,2)
  const [first,second]=track.events.map(event=>rallyEvent(track,event,g.heroes))
  assert.equal(first.finish,null)
  assert.equal(first.camera(31.1),undefined)
  assert.equal(second.camera(30.9),undefined)
  assert.equal(second.finish.by,5)
  assert.equal(second.finish.cause,'Basic attack')
})

test('An advancing Shadow Overlord rally retains its camera and roles across the change of phase',()=>{
  const {g,j,step,finish}=setup(),b=g.bosses[0]
  g.time=595
  b.deadUntil=750
  Object.assign(j,b.spawn)
  assert.ok(sendSignal(g,'objective',b))
  g.time=600
  riverTick(g,b,1/30)
  step(600)
  const track=finish()
  assert.equal(track.rallies.length,1)
  assert.equal(track.rallies[0].name,'Shadow Overlord')
  assert.deepEqual(track.events.map(e=>e.rally),[0,0])
  for(const event of track.events){
    const shot=rallyEvent(track,event,g.heroes)
    assert.equal(shot.camera(599).x,b.spawn.x)
    assert.equal(shot.camera(600).x,b.spawn.x)
  }
  assert.ok(rallyAt(track,599).gather)
  assert.ok(!rallyAt(track,600).gather)
})

test('Missing and malformed role tracks leave older signal replays usable',()=>{
  for(const track of [undefined,{}, {orders:[3,null]}, {orders:[3,{at:3,until:9,rally:0}],rallies:[{at:3,name:'Tyrant',roles:[3]}]}])
    assert.equal(rallyAt(track,4),undefined)
  assert.equal(rallyEvent({},{name:'Attack Tyrant',at:4},[]),undefined)
})
