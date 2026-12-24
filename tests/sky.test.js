import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase,sell} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {observeMovement} from '../web/bot-combat.js'
import {protectionProgress,status} from '../web/health.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {skyBatches} from '../web/sky-effects.js'
import {Scene,Quaternion,Texture} from '../web/lib/three.module.min.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b)
function setup(id,opponent=false){
  const g=new Match(heroes.find(h=>h.id===169))
  const p=g.player,e=g.heroes[5],u=opponent?e:p
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:50,y:50,revealed:10})
  Object.assign(e,{x:52,y:50,revealed:10})
  Object.assign(u,{gold:50000,roamClock:1200})
  assert.ok(purchase(u,indexOf(id)))
  return {g,u,e}
}

test('Dispel keeps the active strength, timer and item art after an upgrade or sale',()=>{
  for(const [id,percent] of [[11311,30],[1157,35]]){
    const {g,u}=setup(id)
    assert.ok(useActive(g,u))
    if(id===11311)assert.ok(purchase(u,indexOf(1157)))
    else assert.ok(sell(u,0))
    const effect=()=>statusList(g).find(e=>e.key==='skyUntil')
    assert.equal(effect().icon,'assets/items/'+id+'.png')
    assert.equal(effect().label,'Dispel −'+percent+'% · 3.0s')
    assert.equal(status(u,0)[1],'−'+percent+'%')
    g.time=2.9
    assert.equal(effect().timer,'0.1s')
    near(protectionProgress(u,g.time,u.team),1/30)
    g.time=3
    assert.equal(effect(),undefined)
    assert.equal(status(u,3),undefined)
    assert.equal(protectionProgress(u,3,u.team),0)
  }
})

test('the protection badge resumes after a stun and gives priority to immunity',()=>{
  const {g,u}=setup(11311)
  Object.assign(u,{stun:1,stunStart:0})
  assert.ok(useActive(g,u))
  assert.equal(status(u,0)[1],'Stunned')
  assert.equal(status(u,1)[1],'−30%')
  near(protectionProgress(u,1,u.team),2/3)
  Object.assign(u,{immune:2,winds:2})
  assert.equal(status(u,1)[1],'Physical')
  assert.equal(status(u,2)[1],'−30%')
  u.hp=0
  assert.equal(status(u,2),undefined)
  assert.equal(protectionProgress(u,2,u.team),0)
})

test('an unseen cast and a gap in sight both hide the exact deadline from opponents',()=>{
  for(const seen of [true,false]){
    const {g,u}=setup(1157,true)
    if(!seen)Object.assign(u,{hiddenUntil:2,revealed:0})
    assert.ok(useActive(g,u))
    assert.equal(protectionProgress(u,0,0),seen?1:0)
    Object.assign(u,{hiddenUntil:2,revealed:0})
    observeMovement(g,1/30)
    g.time=2
    observeMovement(g,1/30)
    assert.equal(status(u,2)[1],'−35%')
    assert.equal(protectionProgress(u,2,0),0)
    near(protectionProgress(u,2,1),1/3)
  }
})

test('reverse seeks restore the witnessed cast, lost sight and refreshed deadline independently',()=>{
  const {g,u,e}=setup(1157)
  beginRecording(g)
  const record=t=>{g.time=t;captureFrame(g,true)}
  record(0)
  g.time=1
  assert.ok(useActive(g,u))
  record(1)
  Object.assign(u,{hiddenUntil:2,revealed:0})
  observeMovement(g,1/30)
  record(1.5)
  g.time=2
  g.hurt(u,e,30000,false,true)
  record(2)
  record(5)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const p=game.player
  for(const t of [2.5,1.25,4.9,.5,1.75,5,1]){
    seek(t,0)
    if(t<1||t>=5){
      assert.equal(status(p,t),undefined)
      continue
    }
    assert.equal(p.skyAt,1)
    assert.equal(p.dome,true)
    assert.equal(p.skyUntil,t>=2?5:4)
    near(protectionProgress(p,t,0),(p.skyUntil-t)/3)
    near(protectionProgress(p,t,1),t<1.5?(4-t)/3:0)
  }
})

test('mobile burst follows the projected actor, skips the eco halo and never replays on a kill',()=>{
  for(const eco of [false,true]){
    const {g,u}=setup(1157,true)
    const scene=new Scene(),camera={quaternion:new Quaternion()}
    const draw=skyBatches(scene,g,camera,new Texture(),!eco&&new Texture())
    const rays=scene.getObjectByName('sky-burst'),halo=scene.getObjectByName('sky-glow')
    assert.ok(useActive(g,u))
    const frame=(t,reduced=false,hidden=new Set())=>draw(hidden,()=>true,()=>({x:10,y:15}),reduced,t)
    frame(0)
    assert.equal(!!halo?.visible,!eco)
    assert.equal(rays.visible,false)
    frame(.05)
    assert.equal(rays.visible,true)
    const pos=rays.geometry.attributes.position
    near(pos.getX(1)-pos.getX(0),7)
    near(pos.getX(1)+pos.getX(0),20.242)
    near(pos.getZ(0),15)
    frame(.2)
    assert.ok(pos.getX(1)-pos.getX(0)<4.01)
    frame(.2,true)
    assert.equal(rays.visible,false)
    frame(.2,false,new Set([u]))
    assert.equal(rays.visible,false)
    u.skyUntil=5
    frame(2.2)
    assert.equal(rays.visible,false)
    assert.ok(!halo?.visible)
    frame(.2)
    assert.equal(rays.visible,true)
    u.skySeenAt=null
    frame(.2)
    assert.equal(rays.visible,false)
  }
})
