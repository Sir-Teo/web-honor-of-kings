import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sampleSling} from '../tools/shot-origins.mjs'
import {slingOrigin} from '../web/assets/shot-origins.js'
import {slingPoint,slingRelease} from '../web/gao.js'
import {slingPose,slingBurst} from '../web/gao-effects.js'
import {frameMotion} from '../web/frame-motion.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {requestSkill} from '../web/skill-buffer.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'

const {sling,dagger}=JSON.parse(readFileSync('web/assets/gao.json'))
const dt=1/30,east={x:1,y:0}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
function duel(){
  const g=new Match(heroes.find(h=>h.id===153)),u=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:40,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:50,y:50})
  const hidden=new Set(),view=frameMotion(g,hidden)
  function tick(count){
    for(let i=0;i<count;i++){view.capture();g.tick(dt)}
  }
  function render(remainder=0){
    view.prepare(remainder)
    view.project(()=>true)
    return view.flight.daggers[0]
  }
  return {g,u,e,tick,render,hidden}
}

test('Sling texture sizes match the prefab metadata and disclose detached stream assignments',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const [name,part,w,h] of [['trail','trail',128,64],['ring','mark',256,128],['glow','flash',64,64]]){
    const file='sling-'+name+'.png',bytes=readFileSync('web/assets/'+file)
    assert.equal(sources[file].match,'visual')
    assert.equal(sources[file].texture,'gao/'+part+'/Texture2D')
    assert.ok(sources[sources[file].texture])
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[w,h])
  }
})

test('the blade leaves both palms at frame seven, with roll and trail sampled at 60 Hz',()=>{
  assert.deepEqual(slingOrigin,sampleSling())
  assert.equal(slingRelease,.1)
  assert.equal(sling.flight.rate,60)
  assert.equal(sling.flight.frames.length,62)
  close(sling.flight.tip,-Math.min(...dagger.position.filter((_,i)=>i%3===2)))
  const a=slingPose(sling,0),b=slingPose(sling,.25)
  close(a.roll,0)
  close(a.length,.6)
  close(b.length,1.2)
  close(b.roll,176.53767*Math.PI/180)
  close(slingPose(sling,14.5/60).roll,(slingPose(sling,14/60).roll+b.roll)/2)
  assert.deepEqual(slingPose(sling,.25,true),a)
})

test('the impact follows the short emitter windows, with only the glow on Low',()=>{
  // The first dense tint sample starts alongside the ring at 100 ms.
  assert.equal(sling.tint.frames.length,28)
  assert.equal(sling.ring.delay*sling.tint.rate,6)
  assert.equal(sling.tint.frames[7][3],1)
  assert.equal(sling.tint.frames[8][3],.86277)
  const draw=(age,low=false,reduced=false)=>{
    const parts=[]
    slingBurst({dagger:{motion:sling},mark:!low,flash:true},age,reduced,(name,size,alpha)=>{
      assert.ok(size>0&&alpha>0&&alpha<=1)
      parts.push(name)
      return {material:{color:{setRGB(...rgb){assert.ok(rgb.every(Number.isFinite))}}}}
    })
    return parts
  }
  assert.deepEqual(draw(.09),[])
  assert.deepEqual(draw(.14),['flash','mark'])
  assert.deepEqual(draw(.14,true),['flash'])
  assert.deepEqual(draw(.14,false,true),['mark'])
  assert.deepEqual(draw(.26),['mark'])
  assert.deepEqual(draw(.31),[])
})

test('leaving Shadow reveals the caster immediately and exposes the dagger only on release',()=>{
  const {g,u,tick,render}=duel()
  assert.ok(g.shadow(u))
  tick(48)
  assert.ok(u.hiddenUntil>g.time)
  assert.ok(requestSkill(g,1,east))
  assert.equal(u.hiddenUntil,0)
  assert.ok(requestSkill(g,0))
  tick(2)
  assert.ok(!render(dt*.9))
  assert.ok(g.input.bufferedSkill)
  u.x=41
  u.face={x:0,y:1}
  tick(1)
  assert.equal(g.input.bufferedSkill,null)
  const p=render(),tip=sling.flight.tip*4.5
  assert.deepEqual(p.origin,{x:41,y:50})
  const grip=slingPoint(p,tip)
  close(grip.x,41+slingOrigin[2])
  close(grip.y,50-slingOrigin[3])
  close(grip.height,1.68257)
  u.stun=g.time+2
  tick(7)
  const next=slingPoint(render(),tip)
  close(next.x+tip,46.7)
  close(next.height,1.15)
})

test('a partial tick cannot see a hidden interceptor, change hit order or advance damage',()=>{
  const {g,u,e,tick,render,hidden}=duel()
  const minion=g.add(1,'minion',{x:42.2,y:50},1000,0,0)
  assert.ok(g.cast(u,1,east))
  tick(4)
  const p=g.daggers[0]
  close(p.x,40.6)
  close(render(dt*.5).x,40.9)
  e.x=42.3
  close(render(dt*.5).x,40.8)
  hidden.add(e)
  close(render(dt*.5).x,40.9)
  close(p.x,40.6)
  assert.ok(!e.dagger&&!minion.dagger)
  tick(1)
  assert.ok(e.dagger&&minion.dagger&&!render())
})

test('an interrupted Sling leaves no recorded flight or mark',()=>{
  for(const reason of ['stun','silence','moonUntil','hp','life']){
    const {g,u,e,tick,render}=duel()
    beginRecording(g)
    g.cast(u,1,east)
    tick(2)
    captureFrame(g)
    if(reason==='life')u.life++
    else u[reason]=reason==='hp'?0:1
    tick(15)
    captureFrame(g)
    assert.ok(!g.daggers.length&&!render()&&!e.dagger)
    assert.ok(!finishRecording(g).field.spells.some(s=>s.key==='daggers'))
  }
})
