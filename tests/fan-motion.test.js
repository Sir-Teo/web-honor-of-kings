import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advanceFan,fanFrame,fanRelease,fanSpeed} from '../web/xiao-qiao.js'
import {frameMotion} from '../web/frame-motion.js'
import {fanTrail} from '../web/fan-trail.js'
import {shotParticles} from '../web/qiao-shot.js'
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
  g.scout(u,{x:50,y:50},5,2)
  const e=g.add(1,'minion',{x:51.7,y:50},5000,0,0)
  step(fanRelease-1/30)
  view.prepare(1/60);view.project(()=>true)
  assert.equal(view.flight.fans.size,0)
  step(1/30)
  close(u.fan.x,40)
  step(10/12-.02-1/30)
  step(1/30)
  close(u.fan.left,.24)
  const f=u.fan
  for(const rate of [60,90,120]){
    const dt=1/rate
    view.prepare(dt);view.project(()=>true)
    const p=view.flight.fans.get(u)
    close(p.x,49.76+dt*fanSpeed)
    close(p.y,50)
    close(p.age,10/12-.02+dt)
  }
  view.prepare(1/40);view.project(()=>true)
  close(view.flight.fans.get(u).x,49.94)
  assert.equal(f.hits,0)
  assert.equal(f.seen.size,0)
  assert.equal(e.hp,e.max)
  step(1/30)
  assert.equal(f.hits,2)
  assert.equal(f.seen.size,1)
  assert.ok(e.hp<e.max)
  close(g.time,fanRelease+10/12-.02+1/30)
})

test('return prediction follows player movement without disclosing a hidden caster',()=>{
  const {g,u,step,view,hidden}=scene()
  g.scout(u,{x:49,y:50},4,2)
  step(fanRelease+.9)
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

test('the fan sweeps its full box at the turn and behind the caster on catch',()=>{
  const {g,u,step}=scene()
  const target=(x,y)=>g.add(1,'minion',{x,y},5000,0,0)
  const edge=target(51.75,51.75),past=target(51.751,50),wide=target(50,51.751)
  assert.equal(fanSpeed,12)
  assert.equal(fanRelease,.266)
  step(fanRelease+10/12-.001)
  assert.equal(edge.hp,edge.max)
  step(.001)
  assert.equal(u.fan.hits,2)
  assert.equal(edge.max-edge.hp,585*(1+.8))
  const behind=target(38.25,50)
  step(10/12)
  assert.equal(u.fan,null)
  assert.equal(behind.max-behind.hp,585*.6)
  assert.equal(past.hp,past.max)
  assert.equal(wide.hp,wide.max)
})

test('tap aiming can pick a visible target touching the leading edge beyond the guide',()=>{
  const g=new Match(heroes.find(h=>h.id===106)),u=g.player,e=g.heroes[5]
  Object.assign(u,{x:40,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:51.75,y:50})
  g.scout(u,e,4,2)
  assert.equal(g.resolveCast(u,0).target,e)
  e.x+=.01
  assert.equal(g.resolveCast(u,0).target,null)
})

test('basic attack trails retain their tier colors, particle limits and release phase across seeks',()=>{
  const {attack:{trail,trailLow,glow}}=JSON.parse(readFileSync('web/assets/xiao-qiao.json'))
  const samples=(layer,t,still=false)=>{
    const out=[]
    shotParticles(layer,t,still,(elapsed,frame,angle)=>out.push({elapsed,frame,angle}))
    return out
  }
  assert.deepEqual([glow.rate,glow.life,glow.count],[6,.2,2])
  close(glow.spin,Math.PI)
  assert.equal(samples(glow,.16).length,1)
  assert.equal(samples(glow,.19).length,2)
  assert.equal(samples(glow,.2).length,1)
  for(const layer of [trail,trailLow]){
    assert.deepEqual([layer.rate,layer.life,layer.count],[25,.2,3])
    close(layer.spin,-1000*Math.PI/180)
    assert.equal(samples(layer,.039).length,1)
    assert.equal(samples(layer,.04).length,2)
    const initial=samples(layer,.08)
    assert.equal(initial.length,3)
    close(initial[0].elapsed,0)
    close(initial[2].elapsed,.08)
    for(let i=0;i<120;i++)assert.ok(samples(layer,i/60).length<=3)
    assert.deepEqual(samples(layer,.08),initial)
    assert.deepEqual(samples(layer,.19,true),samples(layer,0))
  }
  assert.notDeepEqual(samples(trail,0)[0].frame.rgb,samples(trailLow,0)[0].frame.rgb)
})
