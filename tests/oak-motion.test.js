import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {oakDraw} from '../web/assets/shot-origins.js'
import {sampleOak} from '../tools/shot-origins.mjs'
import {oakBow,oakCharge,oakFrame,oakPoint,oakRelease,oakTail} from '../web/oak-bolt.js'
import {frameMotion} from '../web/frame-motion.js'
import {fieldLift} from '../web/attack-motion.js'
import {trailStrip} from '../web/meteor-storm.js'
import {particleFrame} from '../web/particle-frame.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
const data=JSON.parse(readFileSync('web/assets/oak.json'))
test('the Oak Bolt emitter follows the APK Prop2 bone up to its vertical snap',()=>{
  assert.deepEqual(oakDraw,sampleOak())
  assert.equal(oakRelease,1)
  assert.ok(oakBow(29/30).height-oakBow(1).height>.4)
  close(oakBow(29.5/30).height,(oakDraw[29][4]+oakDraw[30][4])/2)
  const u={x:10,y:45}
  for(const v of [{x:1,y:0},{x:0,y:-1},{x:-.6,y:.8}]){
    const p=oakCharge(u,v,1),b={...u,v,distance:0,reach:18}
    assert.deepEqual(p,oakPoint(b))
    close(p.height,fieldLift+oakDraw.at(-1)[4])
    close((p.x-u.x)*v.x+(p.y-u.y)*v.y,oakDraw.at(-1)[2])
    close((p.x-u.x)*v.y-(p.y-u.y)*v.x,oakDraw.at(-1)[3])
    const shot=oakFrame(b,4/32)
    assert.deepEqual(oakPoint(shot),{x:shot.x,y:shot.y,height:1.55})
    close(oakFrame(shot,1).distance,18)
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
  const target=g.add(1,'minion',{x:45.6,y:50},2000,0,1)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  const step=()=>{view.capture();g.tick(1/30)}
  function sample(remainder){
    view.prepare(remainder)
    view.project(()=>true)
    return view.flight.oakBolts[0]
  }
  for(let i=0;i<29;i++)step()
  assert.equal(sample(.032),undefined)
  step()
  const b=g.oakBolts[0]
  close(b.distance,0)
  for(const hz of [60,90,120]){
    const f=sample(1/hz)
    close(f.distance,32/hz)
    close(f.x,45+32/hz)
    assert.equal(b.distance,0)
    assert.equal(target.hp,2000)
  }
  close(sample(.03).distance,.96)
  assert.equal(target.hp,2000)
  step()
  assert.equal(target.hp,1260)
  assert.equal(b.seen.size,1)
  assert.equal(sample(null),b)
  g.units=[u]
  u.y=20
  assert.equal(sample(.01),undefined)
})
