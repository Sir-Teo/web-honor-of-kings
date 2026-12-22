import {yuEffects} from '../web/yu-effects.js'
import {Scene,Texture,TextureLoader,Quaternion} from '../web/lib/three.module.min.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {oakDraw} from '../web/assets/shot-origins.js'
import {sampleOak} from '../tools/shot-origins.mjs'
import {oakBow,oakCharge,oakFrame,oakPoint,oakTail} from '../web/oak-bolt.js'
import {oakPath,oakRelease} from '../web/yu-timing.js'
import {frameMotion} from '../web/frame-motion.js'
import {fieldLift} from '../web/attack-motion.js'
import {trailStrip} from '../web/meteor-storm.js'
import {particleFrame} from '../web/particle-frame.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
const data=JSON.parse(readFileSync('web/assets/oak.json'))
test('the Oak Bolt emitter follows the APK Prop2 bone up to its vertical snap',()=>{
  assert.deepEqual(oakDraw,sampleOak())
  assert.equal(oakRelease,.66)
  assert.ok(oakBow(.66*29/30).height-oakBow(.66).height>.4)
  close(oakBow(.66*29.5/30).height,(oakDraw[29][4]+oakDraw[30][4])/2)
  const u={x:10,y:45}
  for(const v of [{x:1,y:0},{x:0,y:-1},{x:-.6,y:.8}]){
    const p=oakCharge(u,v,1)
    const b={x:u.x+v.x,y:u.y+v.y,v,distance:0,reach:oakPath.distance,flyAt:.726}
    const head=oakPoint(b)
    close(p.x,head.x)
    close(p.y,head.y)
    close(p.height,head.height)
    close(p.height,fieldLift+oakDraw.at(-1)[4])
    close((p.x-u.x)*v.x+(p.y-u.y)*v.y,oakDraw.at(-1)[2])
    close((p.x-u.x)*v.y-(p.y-u.y)*v.x,oakDraw.at(-1)[3])
    const shot=oakFrame(b,4/33,.726)
    assert.deepEqual(oakPoint(shot),{x:shot.x,y:shot.y,height:1.2})
    close(oakFrame(shot,1,1).distance,13.5)
  }
})

test('the Spell1 trail starts transparent, tapers and uses its independent cutoff',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['oak/prefab'].key,'883762665aee66b5')
  assert.equal(sources['oak/clip'].key,'8a931ef5584e64e8')
  assert.equal(sources['oak-ray.png'].match,'visual')
  assert.equal(sources['oak-trail.png'].match,'visual')
  assert.equal(data.trail.end,22/60)
  const strip=trailStrip(data.trail)
  assert.equal(strip.rgba[3],0)
  assert.equal(strip.position[0],-.5)
  assert.ok(Math.abs(strip.position.at(-3))<1e-5)
  assert.ok(strip.rgba[8*4+3]>.38)
  assert.equal(particleFrame(data.trail,0),undefined)
  assert.deepEqual(particleFrame(data.ray,0).rgb,[255,255,255])
  assert.ok(particleFrame(data.ray,.5).alpha>.9)
  assert.equal(particleFrame(data.halo,.5),undefined)
})

test('a visible enemy shot never draws a trail across a gap in team vision',()=>{
  const scout=x=>({x,y:50,team:0,hp:1,range:3})
  const g={player:{team:0},units:[scout(40),scout(50)],scouts:[]}
  const b={u:{team:1},x:50,y:50,v:{x:1,y:0},distance:10}
  assert.equal(oakTail(g,b),3)
  g.units.push(scout(45))
  assert.equal(oakTail(g,b),10)
  assert.equal(b.distance,10)
})

test('Oak Bolt releases on the exact combat tick and draws smooth frames without extra hits',()=>{
  const g=new Match(heroes.find(h=>h.id===174))
  const u=Object.assign(g.player,{x:45,y:50,ranks:[1,1,1]})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const view=frameMotion(g,new Set())
  const target=g.add(1,'minion',{x:48.5,y:50},2000,0,1)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  const step=()=>{view.capture();g.tick(1/30)}
  function sample(remainder){
    view.prepare(remainder)
    view.project(()=>true)
    return view.flight.oakBolts[0]
  }
  for(let i=0;i<19;i++)step()
  assert.equal(sample(.032),undefined)
  step()
  const b=g.oakBolts[0]
  close(b.release,.66)
  close(b.flyAt,.726)
  assert.equal(sample(.032).distance,0)
  step()
  close(sample(.028).distance,33*.002)
  assert.equal(b.distance,0)
  step()
  const residual=33*(22/30-.726)
  close(b.distance,residual)
  for(const hz of [60,90,120]){
    const f=sample(1/hz)
    close(f.distance,residual+33/hz)
    close(f.x,46+residual+33/hz)
    close(b.distance,residual)
    assert.equal(target.hp,2000)
  }
  close(sample(.03).distance,residual+.99)
  assert.equal(target.hp,2000)
  step()
  assert.equal(target.hp,1260)
  assert.equal(b.seen.size,1)
  assert.equal(sample(null),b)
  g.units=[u]
  u.y=20
  assert.equal(sample(.01),undefined)
})

async function particles(t,g){
  const scene=new Scene(),camera={quaternion:new Quaternion()}
  const loads=[]
  t.mock.method(globalThis,'fetch',async url=>({json:()=>JSON.parse(readFileSync('web/'+url))}))
  t.mock.method(TextureLoader.prototype,'loadAsync',async url=>{
    loads.push(url)
    return new Texture()
  })
  const render=await yuEffects(scene,g,camera)
  assert.equal(loads.filter(k=>k==='assets/yu-smoke.png').length,1)
  for(const key of ['luban-glow','bow-light'])assert.ok(!loads.includes('assets/'+key+'.png'))
  return (hidden=new Set())=>{
    render(hidden,()=>true)
    return scene.children.filter(m=>m.visible).map(m=>m.name).sort()
  }
}

test('a projectile in vision does not reveal a hidden enemy crossbow or its smoke',async t=>{
  const yu=heroes.find(h=>h.id===174)
  const pool=heroes.filter(h=>h.id!==yu.id)
  pool.splice(5,0,yu)
  const g=new Match(pool[0],{},null,pool),u=g.heroes[5]
  assert.equal(u.hero.id,174)
  Object.assign(g.player,{x:50,y:50})
  const draw=await particles(t,g)
  const b={u,origin:{x:45,y:50},x:46.6,y:50,v:{x:1,y:0},distance:1.6}
  g.oakBolts.push(b)
  const clear=draw()
  assert.ok(clear.includes('YuJi/star')&&clear.includes('yuanhuan_ryan_0025'))
  const hidden=draw(new Set([u]))
  assert.ok(hidden.includes('Ray_a_0022'))
  assert.ok(!hidden.includes('YuJi/star')&&!hidden.includes('yuanhuan_ryan_0025'))
  assert.deepEqual(draw(),clear)
})

test('Oak Bolt draws the charge, flash and piercing impacts again after a reverse seek',async t=>{
  const g=new Match(heroes.find(h=>h.id===174))
  const u=Object.assign(g.player,{x:45,y:50,ranks:[1,1,1],bonus:{speed:80}})
  for(const [i,v] of g.heroes.slice(5,7).entries())Object.assign(v,{x:51+5*i,y:50,max:9000,hp:9000})
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  // Compare under the same vision as the full-field replay.
  g.scout(u,u,20,3)
  beginRecording(g)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  assert.equal(u.oak.rate,1.4)
  const draw=await particles(t,g),frames=[]
  for(let tick=0;tick<60;tick++){
    g.tick(1/30)
    captureFrame(g)
    frames.push([g.time,draw()])
  }
  assert.ok(frames[10][1].includes('YuJi/ring'))
  assert.ok(frames[15][1].includes('YuJi/star'))
  assert.ok(!frames[15][1].includes('Ray_a_0022'))
  assert.ok(frames[16][1].includes('Ray_a_0022'))
  assert.ok(frames[28][1].includes('baoguang'))
  assert.ok(frames[28][1].filter(n=>n==='Ray_a_0002').length>=2)
  assert.deepEqual(frames.at(-1)[1],[])
  const track=structuredClone(finishRecording(g).field)
  const path=track.spells.find(p=>p.key==='oakBolts')
  assert.equal(path.points.length,3*4)
  const start=.66/1.4+.066
  close(path.props.flyAt,start)
  const {game,seek}=fieldPlayback(g,track)
  const replay=await particles(t,game)
  for(const offset of [.01,-.001,0,.001]){
    seek(start+offset,0)
    const [b]=game.oakBolts
    close(b.distance,Math.max(0,33*offset))
    close(b.x,46+b.distance)
    assert.equal(replay().includes('Ray_a_0022'),offset>=0)
  }
  for(const i of [59,28,16,15,10,15,16,28,59]){
    const [time,expected]=frames[i]
    seek(time,0)
    assert.deepEqual(replay(),expected,'tick '+(i+1))
  }
})
