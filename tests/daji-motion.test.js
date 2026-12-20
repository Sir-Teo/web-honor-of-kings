import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {castDaji,advanceDaji,soulProgress} from '../web/daji.js'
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

test('Soul Impact reaches each point on the APK track and never repeats damage in the hold',()=>{
  const {g,u}=arena()
  const targets=[1.6,6,10.7,15,15.01].map(x=>g.add(1,'minion',{x:40+x,y:50},2000,1,1))
  const outside=g.add(1,'minion',{x:44,y:51.91},2000,1,1)
  const hits=[]
  castDaji(g,u,0,{start:u,v:{x:1,y:0},hit:v=>{hits.push([targets.indexOf(v),g.time]);return true}})
  u.x=34
  const s=g.dajiShots[0]
  for(let i=1;i<=16;i++){
    g.time=i/30
    advanceDaji(g,1/30)
    close(s.x,40+15*soulTravel.points[i]/8.5)
    close(s.left,55-s.x)
    if(i===15)assert.equal(g.dajiShots.length,0)
  }
  assert.deepEqual(hits,[[0,1/30],[1,4/30],[2,8/30],[3,15/30]])
  assert.equal(outside.stacksMagic,undefined)
  const fades=g.fx.filter(f=>f.kind==='soulFade')
  assert.equal(fades.length,1)
  close(fades[0].p.x,55)
  close(fades[0].start,0)
  assert.equal(fades[0].duration,motion.wave.life)
  assert.equal(soulProgress(3),1)
  assert.equal(soulProgress(-1),0)
})

test('one long tick crosses the same targets as a normal cast, including a diagonal edge',()=>{
  for(const dt of [1/30,.05,.8]){
    const {g,u}=arena()
    const e=g.add(1,'minion',{x:49,y:62},2000,1,1)
    castDaji(g,u,0,{start:u,v:{x:.6,y:.8},hit:()=>true})
    for(let i=0;i<18&&g.dajiShots.length;i++){g.time+=dt;advanceDaji(g,dt)}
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
  for(const i of [0,1])castDaji(g,u,i,{start:u,v:{x:1,y:0},target:v,hit:()=>assert.fail('early hit')})
  view.capture()
  g.time=1/30
  advanceDaji(g,1/30)
  const [wave,heart]=g.dajiShots
  const before={...wave}
  for(const rate of [60,90,120]){
    view.prepare(1/rate)
    view.project(()=>true)
    const [a,b]=view.flight.dajiShots
    close(a.x,40+15*soulProgress(g.time+1/rate))
    close(b.x,40+32*(g.time+1/rate))
    assert.deepEqual(wave,before)
    close(heart.x,40+32*g.time)
  }
  hidden.add(v)
  view.project(()=>true)
  assert.equal(view.flight.dajiShots[1],heart)
  view.project(()=>false)
  assert.equal(view.flight.dajiShots.length,0)
})
