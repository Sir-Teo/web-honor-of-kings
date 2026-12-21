import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advanceFan,fanFrame,fanRelease,fanSpeed} from '../web/xiao-qiao.js'
import {frameMotion} from '../web/frame-motion.js'
import {fanTrail} from '../web/fan-trail.js'
import {sampleFan} from '../tools/shot-origins.mjs'
import {fanOrigin} from '../web/assets/shot-origins.js'
import {fanMotion} from '../web/assets/fan-motion.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function scene(){
  const g=new Match(heroes.find(h=>h.id===106))
  const u=Object.assign(g.player,{x:40,y:50,ranks:[1,1,1]})
  const hidden=new Set(),view=frameMotion(g,hidden)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  function step(dt){
    view.capture()
    g.time+=dt
    advanceFan(g,u,dt)
  }
  return {g,u,step,view,hidden}
}

test('Blossoming Fan uses the first forward handle pose and both mobile particle systems',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['xiao-qiao/fan/prefab'].key,'6ee6fa9cbc9effe7')
  assert.equal(sources['xiao-qiao/fan-low/prefab'].key,'a1cd4709d375f2ee')
  assert.equal(sources['fan-trail.png'].match,'visual')
  assert.deepEqual(sampleFan(),fanOrigin)
  assert.equal(fanOrigin[0],13)
  close(fanMotion.spin,-1200*Math.PI/180)
  close(fanMotion.size,1.45)
  close(fanMotion.trail.spin,-1000*Math.PI/180)
  assert.equal(fanMotion.trail.rate,10)
  assert.equal(fanMotion.trail.count,3)
  assert.equal(fanMotion.trail.life,.3)
})

test('the 60, 90 and 120 Hz render paths reverse at maximum range without spending return hits',()=>{
  const {g,u,step,view}=scene()
  g.scout(u,{x:54,y:50},5,2)
  const e=g.add(1,'minion',{x:54.8,y:50},5000,0,0)
  step(12/30)
  view.prepare(1/60);view.project(()=>true)
  assert.equal(view.flight.fans.size,0)
  step(1/30)
  close(u.fan.x,40)
  for(let i=0;i<12;i++)step(1/30)
  close(u.fan.left,.6)
  const f=u.fan
  for(const rate of [60,90,120]){
    const dt=1/rate
    view.prepare(dt);view.project(()=>true)
    const p=view.flight.fans.get(u)
    close(p.x,54.4+dt*fanSpeed)
    close(p.y,50)
    close(p.age,.4+dt)
  }
  view.prepare(1/40);view.project(()=>true)
  close(view.flight.fans.get(u).x,54.7)
  assert.equal(f.hits,0)
  assert.equal(f.seen.size,0)
  assert.equal(e.hp,e.max)
  step(1/30)
  assert.equal(f.hits,2)
  assert.equal(f.seen.size,1)
  assert.ok(e.hp<e.max)
  close(g.time,fanRelease+13/30)
})

test('return prediction follows player movement without disclosing a hidden caster',()=>{
  const {u,step,view,hidden}=scene()
  step(fanRelease+.6)
  step(1/30)
  const f=u.fan
  u.y=60
  view.prepare(1/60)
  view.project(()=>true)
  assert.ok(view.flight.fans.get(u).y>50)
  hidden.add(u)
  view.project(()=>true)
  close(view.flight.fans.get(u).y,50)
  view.project(()=>false)
  assert.equal(view.flight.fans.size,0)
  assert.equal(fanFrame({...f,x:u.x,y:u.y},null,.01,1).catch,0)
  assert.equal(fanFrame({...f,x:u.x,y:u.y},u,.01,1).catch,1)
})

test('fan wake stays at emission positions, resets in fog and is independent per hero',()=>{
  const trail=fanTrail()
  const a={},b={}
  function draw(hero,time,x){
    const rows=[]
    trail(hero,time,x==null?null:{x,y:1,z:0},(p,frame)=>rows.push([p.x,frame.alpha]))
    return rows
  }
  draw(a,0,0)
  draw(b,0,100)
  for(let i=1;i<=7;i++){
    draw(a,i/30,i*1.2)
    draw(b,i/30,100+i*1.2)
  }
  const rows=draw(a,.24,8.64)
  assert.equal(rows.length,3)
  rows.forEach(([x,alpha],i)=>{
    close(x,i*3.6)
    assert.ok(alpha>0&&alpha<.55)
  })
  assert.deepEqual(draw(a,.24,8.64),rows)
  draw(a,.25,null)
  const seen=draw(a,.27,44)
  assert.ok(seen.every(([x])=>x===44))
  assert.equal(draw(b,.27,109).length,3)
})
