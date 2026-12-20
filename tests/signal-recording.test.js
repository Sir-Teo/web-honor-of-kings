import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {sendSignal,trackCall} from '../web/signals.js'
import {riverTick} from '../web/river.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {signalsAt} from '../web/signal-recording.js'

function setup(){
  const g=new Match(heroes[0])
  g.concealed=u=>!!u.unseen
  beginRecording(g)
  const step=t=>{
    g.time=t
    trackCall(g)
    captureFrame(g)
  }
  return {g,step,finish:()=>structuredClone(finishRecording(g)).field}
}

test('a quick report coexists with the last visible target, including between map samples',()=>{
  const {g,step,finish}=setup(),enemy=g.heroes[5]
  Object.assign(enemy,{x:42,y:63})
  g.time=1
  assert.ok(sendSignal(g,'auto',enemy))
  assert.equal(g.call.heroTarget,enemy)
  enemy.x=43
  step(1.03)
  g.time=2
  assert.ok(sendSignal(g,'coming',g.player))
  enemy.unseen=true
  enemy.x=45
  step(2.03)
  enemy.unseen=false
  step(2.06)
  step(6)
  const field=finish()
  assert.ok(!g.recordSignal)
  assert.equal(field.signals.events.length,2)
  assert.deepEqual(field.signals.orders[1].points,[1,42,63,1.03,43,63])
  const {game,seek}=fieldPlayback(g,field)
  const at=t=>{seek(t,5);return game.replaySignals}
  assert.deepEqual(at(5),[])
  assert.deepEqual(at(2.03).map(c=>c.type),['coming'])
  assert.deepEqual(at(2).map(c=>c.type),['attack','coming'])
  assert.equal(at(1.03)[0].x,43)
  assert.equal(at(1)[0].x,42)
  assert.equal(at(1)[0].heroTarget,game.heroes[5])
  assert.deepEqual(at(.99),[])
  assert.equal(at(2.07).length,1)
  assert.ok(!game.call&&!game.signalReport)
  delete field.signals
  assert.deepEqual(at(2),[])
})

test('the wounded icon changes on the combat tick without resetting its pulse',()=>{
  const {g,step,finish}=setup()
  assert.ok(sendSignal(g,'protect',g.player))
  g.player.hp=g.player.max/4
  step(.1)
  step(.2)
  g.player.hp++
  step(.3)
  g.time=1
  assert.ok(sendSignal(g,'missing',g.player))
  g.time=2
  assert.ok(sendSignal(g,'retreat',g.player))
  const {signals}=finish(),at=t=>signalsAt(signals,t,g.heroes)
  assert.deepEqual(at(2).map(c=>c.icon),['retreat'])
  assert.deepEqual(at(1).map(c=>c.icon),['gather','missing'])
  assert.equal(at(.3)[0].at,0)
  assert.equal(at(.1)[0].icon,'wounded')
  assert.equal(at(.099)[0].icon,'gather')
  assert.equal(signals.events.length,3)
})

test('a pre-spawn rally switches markers and clocks on the same order object',()=>{
  const {g,step,finish}=setup(),b=g.bosses[0],t=b.deadUntil
  g.time=t-5
  assert.ok(sendSignal(g,'objective',b))
  g.time=t
  riverTick(g,b,1/30)
  step(t)
  const {signals}=finish(),at=t=>signalsAt(signals,t,g.heroes)[0]
  assert.equal(at(t).type,'attack')
  assert.equal(at(t).at,t)
  assert.ok(!at(t).raised)
  assert.equal(at(t-.01).type,'gather')
  assert.equal(at(t-.01).at,t-5)
  assert.ok(at(t-.01).raised)
  assert.deepEqual(signals.events.map(e=>e.at),[t-5,t])
})

test('orders override river and gank signals, then reveal only a still-visible ping',()=>{
  const {g,step,finish}=setup(),enemy=g.heroes[5],boss=g.bosses[0]
  boss.hp=100
  g.heroes[1].gank={type:'attack',heroTarget:enemy,x:10,y:10,life:enemy.life,at:0,until:3}
  step(0)
  g.riverTeams=[{objective:boss}]
  g.riverPing={type:'attack',objective:boss,x:40,y:40,life:boss.life,at:.1,until:3}
  step(.1)
  g.time=.2
  assert.ok(sendSignal(g,'caution',g.player))
  step(2.2)
  g.riverTeams=[]
  enemy.unseen=true
  step(2.3)
  const {signals}=finish(),at=t=>signalsAt(signals,t,g.heroes)
  assert.equal(at(.05)[0].heroTarget,enemy)
  assert.equal(at(.1)[0].x,40)
  assert.equal(at(.2)[0].type,'caution')
  assert.equal(at(2.2)[0].at,.1)
  assert.deepEqual(at(2.3),[])
  assert.equal(signals.events.length,3)
})

test('Wuyan and Ying seek into their own greeting clips and never resume interrupted gestures',async()=>{
  const {signalPose,greeting}=await import('../web/locomotion.js')
  const {readFileSync}=await import('node:fs')
  for(const id of [117,538]){
    const g=new Match(heroes.find(h=>h.id===id))
    beginRecording(g)
    const step=(t,props={})=>{
      Object.assign(g.player,props)
      g.time=t
      captureFrame(g)
    }
    assert.ok(sendSignal(g,'gather',g.player))
    step(.5,{moving:true})
    step(.6,{moving:false})
    step(1)
    assert.ok(sendSignal(g,'coming',g.player))
    step(1.8,{action:'Atk1',busy:1.95})
    step(2)
    step(3,{moving:true})
    assert.ok(sendSignal(g,'coming',g.player))
    step(3.03,{moving:false})
    step(4)
    const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g)).field)
    const model={clips:{}}
    for(const key of ['FollowMe',greeting(id)])
      model.clips[key]=JSON.parse(readFileSync('web/assets/'+id+'-'+key.toLowerCase()+'.json'))
    const pose=(t,reduced=false)=>{
      seek(t,4)
      return signalPose(game,model,'Idle',reduced)
    }
    assert.equal(pose(3.1),undefined)
    assert.equal(pose(2),undefined)
    assert.equal(pose(1.5).name,greeting(id))
    assert.equal(pose(1.5).elapsed,.5)
    assert.equal(pose(1.5,true),undefined)
    assert.equal(pose(.7),undefined)
    assert.equal(pose(.3).name,'FollowMe')
    assert.equal(pose(1.5).weight,1)
    assert.equal(pose(1.8),undefined)
  }
})
