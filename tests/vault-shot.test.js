import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleVault} from '../tools/shot-origins.mjs'
import {vaultOrigins} from '../web/assets/shot-origins.js'
import {vaultPoint,fireVault} from '../web/vault-shot.js'
import {vaultFlights,vaultReturn} from '../web/yu-timing.js'
import {advanceRangedFlight} from '../web/ranged.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {frameMotion} from '../web/frame-motion.js'
import {vaultLayers} from '../web/yu-vault.js'
import {Scene,Quaternion,Texture} from '../web/lib/three.module.min.js'
import {readFileSync} from 'node:fs'

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' != '+y)

test('vaulting actor and weapon use the same fractional clock without advancing combat',()=>{
  const g=new Match(heroes.find(h=>h.id===174)),u=g.player,v=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:40,y:48,ranks:[1,1,1]})
  Object.assign(v,{x:47.5,y:48,max:20000,hp:20000})
  const view=frameMotion(g,new Set())
  assert.ok(g.cast(u,2,{x:1,y:0}))
  v.x=51
  for(let i=1;i<24;i++){
    view.capture()
    g.tick(1/30)
    const before=[u.x,u.y,v.hp,g.time,u.vault.fired]
    view.prepare(.5/30)
    view.project(()=>true)
    const p=view.point(u),t=view.flight.time
    near(t,(i+.5)/30)
    near(p.x,40+11*(i<9?Math.max(0,Math.min(1,(t-.05)/.214)):1-vaultReturn(t)))
    near(p.y,48)
    assert.deepEqual([u.x,u.y,v.hp,g.time,u.vault.fired],before)
  }
})

test('six alternating poses follow the Spell3 crossbows in any direction and converge on contact',()=>{
  assert.deepEqual(vaultOrigins,sampleVault())
  for(const yaw of [0,.6,Math.PI/2,Math.PI,-1.85]){
    for(const [i,[frame,last,forward,side,height]] of vaultOrigins.at(-1).entries()){
      assert.equal(last,50)
      const at=[.594,.66,.66,.66,.792,.792][i]
      const flight=vaultFlights.at(-1)[i]
      near(flight.release,at)
      near(vaultReturn(at),(at-.4)/.4)
      near(frame,9+27*(at-.3)/.5)
      const target={kind:'hero',x:50+9*Math.sin(yaw),y:48+9*Math.cos(yaw)}
      const shot={v:target,...fireVault(i,{x:50,y:48},yaw,6,target)}
      near(shot.speed,[19,18,18,19.5,18,18][i])
      near((shot.x-50)*Math.sin(yaw)+(shot.y-48)*Math.cos(yaw),1)
      near((shot.x-50)*Math.cos(yaw)-(shot.y-48)*Math.sin(yaw),i===3?-.25:0)
      const start=vaultPoint(shot)
      near(start.height,height+.08)
      near((start.x-50)*Math.sin(yaw)+(start.y-48)*Math.cos(yaw),forward)
      near((start.x-50)*Math.cos(yaw)-(start.y-48)*Math.sin(yaw),side)
      advanceRangedFlight(shot,4,8)
      const mid=vaultPoint(shot)
      near(mid.x,(start.x+shot.x+Math.cos(yaw)*flight.bend)/2)
      near(mid.y,(start.y+shot.y-Math.sin(yaw)*flight.bend)/2)
      near(mid.height,(start.height+1.25+flight.rise)/2)
      advanceRangedFlight(shot,7,7)
      const end=vaultPoint(shot)
      near(end.x,shot.x);near(end.y,shot.y);near(end.height,1.25)
      assert.equal(shot.travel,11)
    }
  }
})

for(const start of [0,1200])test(`all six flights and their fading trails survive a reverse seek at ${start}s`,()=>{
  const g=new Match(heroes.find(h=>h.id===174)),u=g.player,v=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  g.time=start
  Object.assign(u,{x:40,y:48,ranks:[1,1,1],bonus:{speed:200}})
  Object.assign(v,{x:47.5,y:48,max:20000,hp:20000})
  beginRecording(g)
  assert.ok(g.cast(u,2,{x:1,y:0}))
  v.x=51
  const frames=[],releases=new Set()
  function tails(game){
    return [...game.shots.filter(s=>s.yuBolt),...game.fx.filter(f=>f.bowHeight!=null)].map(s=>{
      const now=s.start??game.time
      const points=(s.vaultTrail||[]).filter(p=>p.time<now-1e-5&&p.time>s.release+1e-5)
      return [s.release,s.start??0,...points.flatMap(p=>[Math.fround(p.time),p.x,p.height,p.z])]
    }).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3])
  }
  function sample(game){
    return game.shots.filter(s=>s.yuBolt).map(s=>{
      const p=vaultPoint(s)
      return [s.release,s.travel,s.bowX,s.bowY,p.x,p.y,p.height]
    }).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3])
  }
  for(let i=0;i<64;i++){
    if(i===26)v.y+=2
    g.tick(1/30)
    captureFrame(g)
    const shots=sample(g)
    for(const [release] of shots)releases.add(release)
    frames.push([g.time,shots,tails(g)])
  }
  assert.deepEqual([...releases],[.594,.66,.792].map(t=>start+t))
  const field=structuredClone(finishRecording(g).field)
  const paths=field.shots.filter(s=>s.props.yuBolt)
  assert.equal(paths.length,6)
  assert.deepEqual(paths.map(s=>s.props.release).sort(),[.594,.66,.66,.66,.792,.792].map(t=>start+t))
  for(const path of paths)assert.ok(path.points.every(Number.isFinite))
  const {game,seek}=fieldPlayback(g,field)
  assert.ok(frames.some(([,shots,paths])=>!shots.length&&paths.some(row=>row.length>14)))
  for(const [time,want,wantTails] of frames.reverse()){
    seek(time,0)
    const got=sample(game)
    assert.equal(got.length,want.length)
    got.forEach((row,i)=>row.forEach((v,j)=>near(v,want[i][j])))
    const actual=tails(game)
    assert.deepEqual(actual.map(row=>row.length),wantTails.map(row=>row.length))
    actual.forEach((row,i)=>row.forEach((v,j)=>near(v,wantTails[i][j])))
  }
})

const data=JSON.parse(readFileSync('web/assets/consort-yu.json'))
const loader={loadAsync:async()=>new Texture()}
test('the mobile prefabs retain the wind binding, two ray bursts, trail and low flash',()=>{
  const {wind,arrow,trail,ray,flash,flare}=data.flight
  assert.equal(wind.clip.frames.length,12)
  assert.equal(wind.clip.rate,30)
  assert.equal(wind.clip.frames[9][4],.00283)
  assert.equal(wind.clip.frames[10][4],0)
  assert.deepEqual(arrow.scale,[1,1,.8])
  near(arrow.spin,800*Math.PI/180)
  assert.equal(trail.life,.4)
  assert.equal(trail.color.length,3)
  assert.equal(trail.opacity.length,4)
  assert.deepEqual(ray.bursts,[0,.2])
  near(ray.spin,-500*Math.PI/180)
  assert.equal(flash.delay,.1)
  assert.equal(flare.life,.15)
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const phase of ['jump','contact','flight','impact'])for(const tier of [3,4])
    assert.ok(sources['consort-yu/vault/'+phase+tier])
})

test('detached ribbons retain bends, clip at the first gap in vision and vanish on rewind',async()=>{
  const scene=new Scene(),fx=await vaultLayers(scene,data,false,loader)
  const f={start:10,p:{x:50,y:50},end:{x:44,y:50},release:9.8,bowHeight:4,
    vaultTrail:[{time:9.9,x:47,z:52,height:2.5}]}
  const trail=scene.getObjectByName(data.flight.trail.name)
  function draw(t,seen=()=>true,reduced=false){
    fx.hit(f,t,new Quaternion(),reduced,seen)
    fx.finish()
    const p=trail.geometry.attributes.position,points=[]
    for(let i=0;i<trail.geometry.drawRange.count/6*4;i+=4){
      for(const j of [i,i+1])points.push([(p.getX(j)+p.getX(j+2))/2,(p.getZ(j)+p.getZ(j+2))/2])
    }
    return points
  }
  const path=draw(10.08)
  assert.ok(path.some(([x,z])=>Math.abs(x-47)<1e-5&&Math.abs(z-52)<1e-5))
  assert.ok(path.some(([x])=>Math.abs(x-44)<1e-5))
  const clipped=draw(10.08,p=>p.x>=48||p.x<46)
  assert.ok(clipped.length>0&&clipped.every(([x])=>x>=48))
  assert.deepEqual(draw(10.08,undefined,true),[])
  assert.deepEqual(draw(10.41),[])
  assert.deepEqual(draw(10.08),path)
  fx.finish()
  assert.ok(scene.children.every(m=>!m.visible))
})
