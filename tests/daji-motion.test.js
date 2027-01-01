import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {castDaji,advanceDaji,soulProgress,dajiPoint,dajiRelease} from '../web/daji.js'
import {requestSkill} from '../web/skill-buffer.js'
import {sampleDaji} from '../tools/shot-origins.mjs'
import {dajiOrigins} from '../web/assets/shot-origins.js'
import {frameMotion} from '../web/frame-motion.js'
import {heartTurn,soulWave} from '../web/daji-effects.js'
import {soulTravel} from '../web/assets/soul-travel.js'
import {dajiMotion as motion} from '../web/assets/daji-motion.js'
import * as T from '../web/lib/three.module.min.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function arena(){
  const g=new Match(heroes.find(h=>h.id===109)),u=g.player
  Object.assign(u,{x:40,y:50,ranks:[1,1,1]})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  return {g,u}
}

test('seven spell origins match the 12.1.1.10 hand tracks and converge on the collision line',()=>{
  assert.deepEqual(sampleDaji(),dajiOrigins)
  assert.deepEqual(dajiOrigins.map(rows=>rows.map(r=>r[0])),[[14],[9],[3,6,9,12,15]])
  for(const [i,rows] of dajiOrigins.entries())for(const [order,[,,front,side,y]] of rows.entries()){
    const shot={i,order,x:20,y:30,dx:.6,dy:.8,start:1,left:15,reach:15}
    const p=dajiPoint(shot,1,1)
    close(p.x,20+.6*front+.8*side)
    close(p.y,30+.8*front-.6*side)
    close(p.height,y+.08)
    shot.left=11
    assert.deepEqual(dajiPoint(shot,1.34,1),{x:20,y:30,height:1})
  }
  assert.deepEqual([dajiRelease(0),dajiRelease(1)],[.35,.266])
  assert.deepEqual(dajiOrigins[2].map((_,i)=>dajiRelease(2,i)),[.1,.2,.3,.4,.5])
})

test('windup stays invisible and can be interrupted, released spells survive the caster',()=>{
  for(const i of [0,1])for(const lock of ['stun','silence','moonUntil','death',null]){
    const {g,u}=arena(),v=g.heroes[5]
    Object.assign(v,{x:46,y:50})
    const view=frameMotion(g,new Set())
    assert.ok(g.cast(u,i,{x:1,y:0}))
    view.capture()
    const delay=dajiRelease(i)
    g.time=delay-1/30
    advanceDaji(g,g.time)
    view.prepare(1/60)
    view.project(()=>true)
    assert.equal(view.flight.dajiShots.length,0)
    assert.ok(g.dajiShots[0].drawing)
    if(lock==='death'){u.hp=0;u.life++}
    else if(lock)u[lock]=1
    g.time=delay
    advanceDaji(g,1/30)
    if(!lock){
      assert.equal(g.dajiShots[0].drawing,false)
      close(g.dajiShots[0].x,40)
      u.hp=0;u.life++
    }
    g.time+=.6
    advanceDaji(g,.6)
    assert.equal(g.dajiShots.length,0)
    assert.equal(v.stacksMagic,lock?undefined:1)
  }
})

test('a queued wave begins on charm release and a partial tick advances only the released part',()=>{
  const {g,u}=arena(),v=g.heroes[5]
  Object.assign(v,{x:47.5,y:50})
  assert.ok(requestSkill(g,1,{x:0,y:1}))
  assert.ok(requestSkill(g,0,{x:0,y:1}))
  for(let j=0;j<8;j++)g.tick(1/30)
  const [heart,wave]=g.dajiShots
  assert.equal(heart.drawing,false)
  close(heart.dx,1)
  close(heart.dy,0)
  assert.ok(wave.drawing)
  assert.equal(g.input.bufferedSkill,null)
  u.y=51
  g.tick(.35+.02)
  close(wave.age,.02)
  close(wave.y,51+8.5*soulProgress(.02))
})

test('the two APK controllers resolve the travel track and all four scrolling texture channels',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['daji/wave/motion'].key,'7b62567a4937cf5d')
  assert.equal(sources['daji/cage/motion'].key,'76a8d85b64f886cb')
  assert.equal(soulTravel.points.length,17)
  assert.equal(soulTravel.rate,30)
  assert.equal(motion.uv.frames.length,23)
  assert.deepEqual(motion.uv.frames[0],[2,1,-.5,.6])
  assert.equal(motion.cage.count,2)
  assert.equal(motion.cage.life,.7)
  assert.equal(motion.loop.life,1)
  assert.equal(motion.pulse.delay,.35)
  close(heartTurn(true,.3,false),-Math.PI/2)
  close(heartTurn(false,.3,false),Math.PI/2)
  assert.equal(heartTurn(true,.3,true),0)
  const parts=JSON.parse(readFileSync('web/assets/daji.json'))
  for(const name of ['burst','wave','wake','cage']){
    const {rgba,position}=parts[name]
    const alpha=rgba.filter((_,i)=>i%4===3)
    assert.equal(alpha.length,position.length/3)
    assert.ok(alpha.includes(0)&&alpha.includes(1))
  }
})

test('Soul Impact sweeps a centered 4.5 by 5 box and keeps its last contact until 560 ms',()=>{
  const {g,u}=arena()
  const targets=[-2.51,-2.5,2.5,6,11,11.01].map(x=>g.add(1,'minion',{x:40+x,y:50},2000,1,1))
  const outside=g.add(1,'minion',{x:44,y:52.251},2000,1,1)
  const hits=[]
  castDaji(g,u,0,{start:u,v:{x:1,y:0},hit:v=>{hits.push(targets.indexOf(v));return true}})
  const s=g.dajiShots[0]
  let age=0
  function to(t){
    g.time=.35+t
    advanceDaji(g,t-age)
    age=t
    close(s.x,40+Math.min(8.5,16*t))
    close(s.left,48.5-s.x)
  }
  to(0)
  assert.deepEqual(hits,[1,2])
  u.x=34
  to(.218)
  assert.deepEqual(hits,[1,2])
  to(.219)
  assert.deepEqual(hits,[1,2,3])
  to(.531)
  assert.deepEqual(hits,[1,2,3])
  to(.53125)
  assert.deepEqual(hits,[1,2,3,4])
  targets[5].x=51
  to(.559)
  assert.deepEqual(hits,[1,2,3,4,5])
  to(.56)
  assert.equal(g.dajiShots.length,0)
  assert.equal(outside.stacksMagic,undefined)
  const fades=g.fx.filter(f=>f.kind==='soulFade')
  assert.equal(fades.length,1)
  close(fades[0].p.x,48.5)
  close(fades[0].start,.35)
  assert.equal(fades[0].duration,motion.wave.life)
  assert.equal(soulProgress(3),1)
  assert.equal(soulProgress(-1),0)
})

test('one long tick crosses the same targets as a normal cast, including a diagonal edge',()=>{
  for(const dt of [1/30,.05,.8]){
    const {g,u}=arena()
    const e=g.add(1,'minion',{x:40+.6*11-.8*2.25,y:50+.8*11+.6*2.25},2000,1,1)
    castDaji(g,u,0,{start:u,v:{x:.6,y:.8},hit:()=>true})
    for(let i=0;i<31&&g.dajiShots.length;i++){g.time+=dt;advanceDaji(g,dt)}
    assert.equal(e.stacksMagic,1)
    assert.equal(g.fx.filter(f=>f.kind==='heartHit').length,1)
  }
})

test('all four headings point the bright edge and crest forward and put both wake copies behind',()=>{
  for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const parts=[]
    soulWave((name,size,a,pitch,yaw)=>{
      const m=new T.Mesh()
      m.rotation.set(pitch,yaw,0,'YXZ')
      m.scale.setScalar(size)
      parts.push({name,m})
      return m
    },.22,1,-Math.atan2(y,x),false)
    assert.deepEqual(parts.map(p=>p.name),['wave','crest','wake','wake'])
    for(const {name,m} of parts){
      const axis=name==='wave'?[-1,0,0]:name==='crest'?[0,1,0]:[1,0,0]
      const v=new T.Vector3(...axis).applyQuaternion(m.quaternion)
      close(v.x*x+v.z*y,name==='wake'?-1:1)
    }
  }
})

test('between ticks the visible wave and hearts advance without striking or tracking hidden targets',()=>{
  const {g,u}=arena(),v=g.heroes[5],hidden=new Set()
  Object.assign(v,{x:48,y:50,stun:5})
  const view=frameMotion(g,hidden)
  for(const i of [0,1]){
    g.time=-dajiRelease(i)
    castDaji(g,u,i,{start:u,v:{x:1,y:0},target:v,hit:()=>assert.fail('early hit')})
  }
  g.time=0
  advanceDaji(g,.3)
  view.capture()
  g.time=1/30
  advanceDaji(g,1/30)
  const [wave,heart]=g.dajiShots
  const before={...wave}
  for(const rate of [60,90,120]){
    view.prepare(1/rate)
    view.project(()=>true)
    const [a,b]=view.flight.dajiShots
    close(a.x,40+8.5*soulProgress(g.time+1/rate))
    close(b.x,40+13*(g.time+1/rate))
    assert.deepEqual(wave,before)
    close(heart.x,40+13*g.time)
  }
  hidden.add(v)
  view.project(()=>true)
  assert.equal(view.flight.dajiShots[1],heart)
  view.project(()=>false)
  assert.equal(view.flight.dajiShots.length,0)
})

test('Strike a Pose closes on a fleeing hero at 13 units per second after release',()=>{
  for(const rate of [30,60,120]){
    const {g,u}=arena(),v=g.heroes[5]
    Object.assign(v,{x:46,y:50})
    const hits=[]
    castDaji(g,u,1,{start:u,v:{x:1,y:0},target:v,hit:()=>{hits.push(g.time);return true}})
    g.time=.266
    advanceDaji(g,.266)
    // Run away at 3 units/s. After launch a 5-unit gap closes in half a second.
    for(let i=1;i<=rate;i++){
      v.x=46+3*i/rate
      g.time=.266+i/rate
      advanceDaji(g,1/rate)
    }
    assert.deepEqual(hits,[.766])
    assert.equal(g.dajiShots.length,0)
  }
})

test('Heartbreaker starts within eight units, samples nine on each pulse, then tracks outside it',()=>{
  const {g,u}=arena(),v=g.heroes[5]
  Object.assign(v,{x:48.001,y:50,hp:8000,max:8000})
  assert.equal(g.cast(u,2),false)
  v.x=48
  assert.ok(g.cast(u,2))
  for(let tick=1;tick<=15;tick++){
    v.x=tick===3||tick===15?49:49.001
    g.tick(1/30)
  }
  assert.deepEqual(g.dajiShots.map(p=>p.order),[0,4])
  close(g.dajiShots[0].x,44.8)
  close(g.dajiShots[1].x,40)
  v.x=50
  for(let tick=1;tick<=10;tick++)g.tick(1/30)
  assert.equal(v.stacksMagic,undefined)
  g.tick(1/30)
  assert.equal(v.stacksMagic,1)
  assert.equal(g.dajiShots.length,1)
  for(let tick=1;tick<=12;tick++)g.tick(1/30)
  assert.equal(v.stacksMagic,2)
  assert.equal(g.dajiShots.length,0)
})
