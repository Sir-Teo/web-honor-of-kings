import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {observerView} from '../web/watch-game.js'
import {tickSpirits,spiritVisible,spiritContact,travelTime,makeSpirits} from '../web/vision-spirit.js'
import {restoreSpirits,spiritEvents} from '../web/spirit-recording.js'

test('an observer sees both watching spirits without giving either team vision or changing contact progress',()=>{
  const g=new Match(heroes[0]),view=observerView(g)
  for(const i of [0,2]){
    const s=g.spirits[i]
    s.tower.hp=0
    Object.assign(g.heroes[s.team*5],s.trigger)
  }
  tickSpirits(g)
  g.time=travelTime
  tickSpirits(g)
  for(const i of [0,2]){
    const s=g.spirits[i]
    assert.equal(s.state,'watching')
    assert.ok(spiritVisible(view,s,1-s.team))
    assert.ok(!spiritVisible(g,s,1-s.team))
    assert.ok(!spiritVisible(view,g.spirits[i+1],0))
  }
  const s=g.spirits[2]
  Object.assign(g.heroes[1],s.path.at(-1))
  tickSpirits(g)
  g.time+=.5
  Object.assign(g.player,s.path.at(-1))
  tickSpirits(g)
  assert.equal(spiritContact(view,s).start,travelTime)
  assert.equal(spiritContact(g,s).start,g.time)
  assert.equal(s.contacts.size,2)
})

test('sparse spirit tracks recover the exact bends, continuous holds, credited heroes, expiry and rearm on all routes',()=>{
  for(let i=0;i<4;i++){
    const g=new Match(heroes[0]),s=g.spirits[i]
    beginRecording(g)
    const at=t=>{g.time=t;tickSpirits(g);captureFrame(g)}
    const side=s.team*5,foe=5-side,waker=g.heroes[side+2],first=g.heroes[foe+1],second=g.heroes[foe+2]
    s.tower.hp=0
    at(2)
    Object.assign(waker,s.trigger)
    at(3)
    Object.assign(waker,waker.spawn)
    const points=[]
    for(let j=1;j<=151;j++){
      at(3+j/30)
      points.push({x:s.x,y:s.y,yaw:s.yaw})
    }
    Object.assign(first,s.path.at(-1))
    at(9)
    Object.assign(second,s.path.at(-1))
    at(9.25)
    first.life++
    at(10)
    at(10.75)
    assert.equal(s.dispeller,foe+2)
    Object.assign(first,first.spawn)
    Object.assign(second,second.spawn)
    at(123)
    Object.assign(waker,s.trigger)
    at(124)
    at(130)
    at(184)
    const {field}=structuredClone(finishRecording(g))
    assert.equal(field.spirits[i].length,22)
    assert.ok(JSON.stringify(field.spirits).length<3300)
    const {game,seek}=fieldPlayback(g,field)
    const map={heroes:g.heroes,spirits:makeSpirits()}
    const events=spiritEvents(field.spirits,g.heroes)
    assert.deepEqual(events.map(e=>[e.at,e.caster]),[[3,side+2],[9.25,foe+2],[124,side+2]])
    assert.match(events[1].name,/drove away/)
    assert.deepEqual(events[1].camera(11),s.path.at(-1))
    assert.equal(events[0].camera(124),undefined)
    const spirit=game.spirits[i]
    for(const [t,state] of [[184,'cooldown'],[130,'watching'],[123,'ready'],[11,'cooldown'],[9.5,'watching'],
      [0,'sealed'],[2,'ready'],[3,'running'],[10.75,'cooldown'],[10.5,'watching']]){
      seek(t,0)
      restoreSpirits(map,field.spirits,t)
      assert.equal(spirit.state,state)
      assert.equal(map.spirits[i].state,state)
      assert.equal(spirit.dispelled,t===11||t===10.75)
      assert.equal(spirit.contacts.size,t===9.5||t===10.5?2:0)
      if(state==='ready'||state==='sealed')assert.equal(spirit.start,undefined)
    }
    assert.equal(spirit.contacts.get(game.heroes[foe+1]).start,10)
    assert.equal(spiritContact(game,spirit).start,9.25)
    assert.equal(game.scouts.length,1)
    for(let j=150;j>=0;j-=3){
      const t=3+(j+1)/30
      seek(t,side)
      const {x,y,yaw}=points[j]
      assert.deepEqual({x:spirit.x,y:spirit.y,yaw:spirit.yaw},{x,y,yaw})
      assert.deepEqual(events[0].camera(t),{x,y})
    }
    delete field.spirits
    const old=fieldPlayback(g,field)
    old.seek(10,0)
    assert.ok(old.game.spirits.every(v=>v.state==='sealed'))
    assert.deepEqual(spiritEvents(undefined,g.heroes),[])
  }
})
