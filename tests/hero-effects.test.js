import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Texture,PerspectiveCamera} from '../web/lib/three.module.min.js'
import {measureSteps} from '../tools/footfalls.mjs'
import {footfalls} from '../web/assets/footfalls.js'
import {heroEffects} from '../web/hero-effects.js'
import {contacts,stepTrails} from '../web/footfalls.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {indexOf,purchase} from '../web/equipment.js'
import {beginRecording,captureFrame,finishRecording,frameAt} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {revivalStatus,revivalEvents} from '../web/replay-revival.js'

test('both soles follow the trimmed run tracks, including alternate ground runs',()=>{
  assert.deepEqual(measureSteps(),footfalls)
  assert.deepEqual(heroes.filter(h=>!footfalls[h.id]).map(h=>h.id).sort(),[110,118,184])
  for(const [period,left,right] of Object.values(footfalls)){
    const gap=Math.abs(right[0]-left[0])/period
    assert.ok(gap>.25&&gap<.75)
    for(const [distance,x,z] of [left,right]){
      assert.ok(distance>=0&&distance<period)
      assert.ok(Math.hypot(x,z)<.8)
    }
  }
})

test('walking speed affects cadence and keeps the same world contact across render rates',()=>{
  for(const fps of [12,30,90])for(const speed of [2,4,7]){
    const marks=[]
    for(let i=0;i<fps;i++){
      const x=speed*i/fps,y=speed*(i+1)/fps
      contacts(footfalls[166],40+x,40,x,i/fps,40+y,40,y,(i+1)/fps,m=>marks.push(m))
    }
    const {x,y,at,surface}=marks[0], [phase,right,forward]=footfalls[166][2]
    assert.equal(surface,'water')
    assert.ok(Math.abs(at*speed-phase)<1e-7&&Math.abs(x-40-phase-forward)<1e-7&&Math.abs(y-40+right)<1e-7)
    assert.ok(marks.length>=1)
  }
  const stamps=[]
  contacts(footfalls[105],40,40,1,0,44,40,5,.4,m=>stamps.push(m.at))
  assert.deepEqual(stamps.sort(),[.0125,.1625,.3125])
  contacts(footfalls[166],40,40,0,0,55,40,.9,.2,()=>assert.fail('blink'))
})

test('walking effects clear on lost sight, launch, reverse seek, defeat and reuse',()=>{
  const u={hero:heroes[0],x:48,y:50,hp:1,life:1,runDistance:0}
  const draw=stepTrails()
  const frame=(t,hidden=false)=>{
    const marks=[]
    draw({heroes:[u]},t,new Set(hidden?[u]:[]),()=>true,v=>v,(m,f)=>marks.push([m,f]))
    return marks
  }
  assert.deepEqual(frame(0),[])
  u.runDistance=.8;u.x+=.8
  const first=frame(.2)
  assert.equal(first.length,1)
  assert.equal(first[0][0].surface,'dust')
  assert.deepEqual(frame(.2),first)
  assert.deepEqual(frame(.21,true),[])
  assert.deepEqual(frame(.22),[])
  u.launchedUntil=2
  assert.deepEqual(frame(.23),[])
  u.hp=0
  assert.deepEqual(frame(2),[])
  u.life++;u.hp=1
  assert.deepEqual(frame(3),[])
  assert.deepEqual(frame(.1),[])
})

test('simultaneous hero defeats own their ribbon UV clocks and use sight at impact',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera()
  const down=(x,at,sight)=>({hero:heroes[0],hp:0,defeat:{at,x,y:40,sight}})
  const g={settings:{quality:'standard'},heroes:[down(4,1,1),down(8,1.2,3)],visionTeam:0}
  const layers=heroEffects(scene,camera,g,u=>u)
  for(const k of ['glow','beam','ribbon'])layers.attach(k,new Texture())
  const sample=(t,reduced=false,ending=null)=>{
    layers.draw(new Set(),()=>true,reduced,ending,t,t)
    return scene.children.filter(c=>c.visible&&c.name==='ms_CPgt_mh_051').map(m=>m.material.map.offset.x)
  }
  const both=sample(1.25)
  assert.equal(both.length,2)
  assert.notEqual(both[0],both[1])
  assert.ok(scene.getObjectByName('glow_baodian').visible)
  g.visionTeam=1
  assert.deepEqual(sample(1.25),[both[1]])
  g.visionTeam=0
  assert.deepEqual(sample(1.25,true),[])
  assert.deepEqual(sample(1.25,false,0),[])
  assert.deepEqual(sample(3),[])
  assert.deepEqual(sample(1.25),both)
  g.heroes[1].sanctuary={}
  assert.deepEqual(sample(1.25),[both[0]])
})

test('map and 3D replay preserve walking, Sanctuary, its return flash and an ordinary respawn deadline',()=>{
  const g=new Match(heroes[0]),u=g.player,v=g.heroes[5]
  Object.assign(u,{x:48,y:50,gold:25000,runDistance:0})
  Object.assign(v,{x:51,y:50})
  assert.ok(purchase(u,indexOf(1337)))
  beginRecording(g)
  for(let i=1;i<=9;i++){
    g.time=i/30
    u.runDistance=i*.1;u.x=48+u.runDistance;u.moving=true
    captureFrame(g)
  }
  u.moving=false
  g.time=1;g.hurt(v,u,50000,false,true);captureFrame(g)
  g.time=3;g.respawn(u);captureFrame(g)
  g.time=4;g.hurt(v,u,50000,false,true);captureFrame(g)
  g.time=5
  const track=structuredClone(finishRecording(g))
  const {game,seek}=fieldPlayback(g,track.field)
  assert.deepEqual(revivalEvents(undefined,g.heroes),[])
  const events=revivalEvents(track.field,g.heroes)
  assert.equal(events.length,1)
  assert.equal(events[0].caster,0)
  assert.equal(events[0].at,1)
  const sample=t=>{
    seek(t,0)
    const p=game.heroes[0],marker=frameAt(track,t).heroes[0]
    assert.deepEqual(marker.sanctuary??null,p.sanctuary??null)
    return {p,marker}
  }
  const steps=stepTrails()
  const walk=()=>{
    const {p}=sample(.3),marks=[]
    steps(game,.3,new Set(),u=>u===p,u=>u,(m,f)=>marks.push([m,f]))
    return marks
  }
  const first=walk()
  assert.equal(first.length,1)
  assert.equal(revivalStatus(sample(2.5).marker,2.5),'Reviving · 0.5s')
  assert.equal(sample(3).p.revivedAt.time,3)
  assert.match(revivalStatus(sample(4.1).marker,4.1),/^Defeated · /)
  assert.ok(!sample(2).p.revivedAt)
  assert.ok(!sample(.9).p.sanctuary)
  assert.deepEqual(walk(),first)
})
