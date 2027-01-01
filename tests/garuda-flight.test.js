import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Texture,TextureLoader,Scene,Quaternion} from '../web/lib/three.module.min.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {arrowAlpha,barrageLayers} from '../web/garuda-flight.js'
import {volleyAngle,volleyDue,volleyCount,volleyWidth,volleyRadius,screensVolley} from '../web/garuda-motion.js'
import {previewRecast} from '../web/weapon-stage.js'
import {frameMotion} from '../web/frame-motion.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const {barrage}=JSON.parse(readFileSync('web/assets/feathers.json'))
const east={x:1,y:0}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
function duel(){
  const g=new Match(heroes.find(h=>h.id===110)),u=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:40,y:48,ranks:[1,1,1]})
  Object.assign(e,{x:50,y:70})
  return {g,u,e}
}

test('one firing schedule emits all 90 arrows while moving at 20, 30, 60 and 120 Hz',()=>{
  for(const hz of [20,30,60,120]){
    const {g,u}=duel()
    assert.ok(g.cast(u,2,east))
    assert.equal(g.queue.filter(q=>q.u===u).length,0)
    const fired=new Set()
    for(let i=1;i<=Math.ceil(5.35*hz);i++){
      u.y=48+i/hz
      g.tick(1/hz)
      for(const shot of g.feathers){
        if(fired.has(shot.release))continue
        close(shot.release,.85+fired.size/20)
        close(shot.v.x,Math.cos(volleyAngle(fired.size)))
        close(shot.y-(19-shot.left)*shot.v.y,48+i/hz)
        fired.add(shot.release)
      }
      assert.equal(fired.size,volleyDue(i/hz))
      if(i/hz>=1&&u.volley?.left>0)assert.equal(u.volley.left,previewRecast(110,i/hz).arrows)
    }
    assert.equal(u.volley,null)
    assert.equal(fired.size,90)
  }
})

test('forward arrows sweep a two-unit box only from 50 to 700 ms after release',()=>{
  for(const [distance,side,hit] of [[1.9,1,true],[1.9,1.01,false],[20.1,0,true],[20.11,0,false]]){
    const {g,u,e}=duel()
    g.cast(u,2,east)
    g.tick(.85)
    const {v}=g.feathers[0]
    // Isolate the first arrow, including its one-unit offset behind the caster.
    u.volley=null
    e.x=u.x+v.x*distance-v.y*side
    e.y=u.y+v.y*distance+v.x*side
    g.tick(.049)
    assert.equal(e.hp,e.max)
    g.tick(.001)
    assert.equal(e.hp<e.max,hit&&distance===1.9)
    g.tick(.649)
    if(distance>20)assert.equal(e.hp,e.max)
    g.tick(.03)
    assert.equal(e.hp<e.max,hit)
    assert.equal(g.feathers.length,0)
  }
})

test('Burst checks Dread at release and stops at the radial contact boundary',()=>{
  for(const distance of [11.4,11.41]){
    const {g,u,e}=duel()
    g.cast(u,2,{x:0,y:-1})
    for(let i=0;i<30;i++)g.tick(1/30)
    Object.assign(e,{x:u.x+4,y:u.y})
    assert.ok(g.cast(u,2))
    g.tick(.49)
    e.x=u.x+distance
    g.tick(.01)
    assert.ok(!e.dread)
    g.tick(.329)
    assert.equal(e.hp,e.max)
    g.tick(.01)
    assert.equal(e.hp<e.max,distance===11.4)
  }
})

test('partial frames stop at the first visible contact and keep the simulation untouched',()=>{
  const {g,u,e}=duel(),hidden=new Set(),view=frameMotion(g,hidden)
  g.cast(u,2,east)
  g.tick(.85)
  view.capture();g.tick(1/30)
  const shot=g.feathers[0]
  Object.assign(e,{x:42.15,y:48})
  const minion=g.add(1,'minion',{x:42,y:48},2000,0,0)
  const probe=()=>{
    view.prepare(.03)
    view.project(()=>true)
    return view.flight.feathers[0].x
  }
  const first=probe()
  assert.ok(first>41.9&&first<42.1)
  hidden.add(minion)
  assert.ok(probe()>42.1&&probe()<42.2)
  hidden.add(e)
  close(probe(),40+(-1+28*(1/30+.03))*shot.v.x)
  assert.equal(minion.hp,2000)
  close(shot.x,40+(-1+28/30)*shot.v.x)
  g.tick(1/30)
  const impact=g.fx.find(f=>f.kind==='barrageEnd')
  close(impact.p.x,first)
  assert.ok(impact.contact&&minion.hp<2000&&e.hp===e.max)
})

test('point-blank Burst delivers every hit with one flash and no scheduled shots left',()=>{
  const {g,u}=duel()
  g.cast(u,2,east)
  g.tick(1)
  const count=u.volley.left
  assert.equal(count,86)
  assert.ok(g.cast(u,2))
  g.tick(.48)
  const e=g.add(1,'minion',{x:u.x,y:u.y},30000,0,0)
  const hurt=g.hurt.bind(g)
  const hits=[]
  g.hurt=(owner,v,...args)=>{if(v===e)hits.push(args[0]);return hurt(owner,v,...args)}
  g.tick(.02)
  assert.equal(hits.length,30)
  assert.equal(hits[0],150)
  assert.ok(hits.slice(1).every(power=>power===54))
  g.tick(.066)
  assert.equal(hits.length,59)
  g.tick(.066)
  assert.equal(hits.length,count+1)
  assert.equal(g.fx.filter(f=>f.kind==='barrageEnd'&&f.contact).length,1)
  g.tick(.55)
  assert.equal(g.feathers.length,0)
  g.tick(2)
  assert.equal(hits.length,count+1)
})

test('rewinding across Burst restores regular arrows, radial arrows and detached impact trails',()=>{
  const {g,u}=duel()
  beginRecording(g)
  g.cast(u,2,east)
  const samples=[]
  function snapshot(game){
    return [game.feathers.filter(p=>p.scatter).length,game.feathers.filter(p=>!p.scatter).length,
      game.fx.filter(f=>f.kind==='barrageEnd').map(f=>[f.p.x,f.p.y,f.end.x,f.end.y,f.contact,f.scatterShot])]
  }
  for(let i=0;i<80;i++){
    if(i===45)assert.ok(g.cast(u,2))
    g.tick(1/30)
    captureFrame(g)
    samples.push([g.time,snapshot(g)])
  }
  assert.ok(samples.some(([,s])=>s[0]>30&&s[1]&&s[2].length))
  const {seek,game}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,want] of samples.reverse()){
    seek(t,0)
    assert.deepEqual(snapshot(game),want)
  }
})

test('both tiers bind the dedicated projectile and hit layers, with optional trails',async t=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const key of ['flight','burst','hit'])for(const tier of [3,4])
    assert.ok(sources['garuda/barrage/'+key+'/LOD'+tier])
  for(const name of ['arrow','trail','hit'])assert.equal(sources['garuda-'+name+'.png'].match,'visual')
  assert.equal(barrage.trail.life,.3)
  assert.equal(barrage.hit.life,.15)
  close(arrowAlpha(barrage.flight,13/30),.648)
  close(arrowAlpha(barrage.burst,13/30),1)
  const urls=[]
  t.mock.method(TextureLoader.prototype,'loadAsync',async path=>{urls.push(path);return new Texture()})
  for(const low of [true,false]){
    const scene=new Scene()
    urls.length=0
    const fx=await barrageLayers(scene,barrage,low)
    assert.equal(urls.includes('assets/garuda-trail.png'),!low)
    const count=name=>scene.getObjectByName(name)?.geometry.drawRange.count/6||0
    fx.preview(.7,previewRecast(110,1),false)
    fx.finish()
    assert.equal(count('guangjian_01'),86)
    assert.equal(count('tuowei_03_02'),0)
    fx.preview(1.28,null,false)
    fx.impact({x:40,y:48},.06,{quaternion:new Quaternion()})
    fx.finish()
    assert.equal(count('guangjian_01'),9)
    assert.equal(count('BaoDian01'),1)
    assert.equal(count('tuowei_03_02')>0,!low)
    fx.preview(1.28,null,true)
    fx.finish()
    assert.equal(count('guangjian_01'),9)
    assert.equal(count('tuowei_03_02'),0)
    assert.equal(count('BaoDian01'),0)
    if(!low){
      fx.tail(45,1.5,48,1,0,5,.06,1,p=>p.x>=43)
      fx.finish()
      const mesh=scene.getObjectByName('tuowei_03_02')
      assert.ok(mesh.visible)
      for(let i=0;i<mesh.geometry.drawRange.count*4/6;i++)
        assert.ok(mesh.geometry.attributes.position.getX(i)>=43)
    }
    fx.finish()
    assert.ok(scene.children.every(o=>!o.visible))
  }
})

test('Garuda barrage hits inherit half scale and keep one random orientation per impact',async t=>{
  t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture())
  const scene=new Scene(),camera={quaternion:new Quaternion()}
  const fx=await barrageLayers(scene,barrage,false)
  const pos=scene.getObjectByName('BaoDian01').geometry.attributes.position
  function edge(start,age){
    fx.impact({x:40,y:48},age,camera,start)
    fx.finish()
    const x=pos.getX(1)-pos.getX(0),y=pos.getY(1)-pos.getY(0)
    return {width:Math.hypot(x,y),angle:Math.atan2(y,x)}
  }
  close(barrage.hit.width[0][1],6*.5)
  close(barrage.hit.rotation[0],0)
  close(barrage.hit.rotation[1],Math.PI*2)
  const first=edge(2,.06)
  close(first.width,2.241209)
  close(edge(2,.11).angle,first.angle)
  assert.notEqual(edge(3,.06).angle,first.angle)
  assert.deepEqual(edge(2,.06),first)
})

test('the aiming edges and blocker limits follow all 90 live arrow angles',()=>{
  for(const depth of [1,4,8,12,18,23]){
    const offsets=Array.from({length:volleyCount},(_,i)=>{
      const angle=volleyAngle(i)
      return (depth*Math.sin(angle)+volleyRadius)/Math.cos(angle)
    })
    assert.ok(Math.abs(Math.max(...offsets)-volleyWidth(depth))<1e-8)
    const edge=Math.min(...offsets)
    for(const sign of [-1,1]){
      assert.equal(screensVolley(depth,sign*Math.max(0,edge-.01)),edge>=0)
      assert.equal(screensVolley(depth,sign*(Math.max(0,edge)+.01)),false)
    }
  }
})
