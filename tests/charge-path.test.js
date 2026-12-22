import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginCharge} from '../web/ying.js'
import {sampleCharge,chargePoints,recordedCharge} from '../web/charge-path.js'
import {chargeTrails} from '../web/assets/charge-trails.js'
import {frameMotion} from '../web/frame-motion.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {ribbons} from '../web/trail-ribbon.js'
import {Scene,Texture,Vector3} from '../web/lib/three.module.min.js'

function charge(){
  const g=new Match(heroes.find(h=>h.id===538)),u=g.player
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:44,y:50,face:{x:1,y:0},moving:true,runYaw:Math.PI/2,ranks:[1,1,1]})
  g.input.move={x:1,y:0}
  g.input.aiming=true
  beginCharge(g,u)
  return {g,u}
}

test('both charge ribbons end at their own sockets between movement ticks',()=>{
  const {g,u}=charge(),frames=frameMotion(g,new Set())
  assert.deepEqual(chargeTrails.map(l=>l.trail.life),[.8,.7])
  for(let i=0;i<45;i++){frames.capture();g.tick(1/30)}
  assert.ok(u.cloudPath.length<=26)
  for(const fraction of [0,.25,.5,.75,1]){
    const t=frames.prepare(fraction/30)
    const head=frames.point(u)
    assert.equal(frames.flight.travelTime,t)
    for(const layer of chargeTrails){
      const points=chargePoints(u,head,t,layer),p=points.at(-1)
      assert.ok(points.length>=20)
      assert.ok(Math.abs(p.x-head.x-layer.offset[2])<1e-6)
      assert.ok(Math.abs(p.z-head.y+layer.offset[0])<1e-6)
      assert.equal(p.y,layer.offset[1])
      for(let i=1;i<points.length;i++)assert.ok(points[i].x>points[i-1].x)
    }
  }
})

test('hidden movement, Flash, teleport and the end of a hold break the path',()=>{
  const {g,u}=charge()
  u.team=1
  g.player=g.heroes[1]
  g.concealed=()=>true
  sampleCharge(g,u)
  assert.equal(u.cloudPath,null)
  g.concealed=()=>false
  function step(){g.time+=1/30;u.x+=.18;sampleCharge(g,u)}
  step()
  assert.equal(u.cloudPath.length,1)
  step()
  assert.equal(u.cloudPath.length,2)
  u.common='flash';u.commonReady=120
  u.x+=4
  step()
  assert.equal(u.cloudPath.length,1)
  step()
  assert.equal(u.cloudPath.length,2)
  u.teleportedAt=g.time+1/30;u.y+=10
  step()
  assert.equal(u.cloudPath.length,1)
  u.chargingAt=null
  step()
  assert.equal(u.cloudPath,null)
  const path=recordedCharge({times:[1,1.1,1.2],points:[0,0,0,0,768,0,0,0,800,0,0,0],blinks:[1.1]},1,1.2)
  assert.deepEqual(path.map(p=>p.x),[3,3.125])
})

test('a turn is reconstructed from recorded positions on the first frame after rewind',()=>{
  const {g,u}=charge()
  beginRecording(g)
  const samples=new Map()
  for(let frame=1;frame<=48;frame++){
    if(frame===25)g.input.move={x:0,y:-1}
    g.tick(1/30)
    captureFrame(g)
    if([16,24,31,43].includes(frame))
      samples.set(g.time,chargeTrails.map(layer=>chargePoints(u,u,g.time,layer)))
  }
  const track=structuredClone(finishRecording(g).field)
  assert.ok(track.actors.every(a=>!a.changes.cloudPath))
  const {game,seek}=fieldPlayback(g,track)
  for(const [t,layers] of [...samples].reverse()){
    seek(t,0)
    for(const [i,layer] of chargeTrails.entries()){
      const points=chargePoints(game.player,game.player,t,layer)
      assert.equal(points.length,layers[i].length)
      for(const [j,p] of points.entries()){
        const q=layers[i][j]
        assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<.004)
        assert.equal(q.t,p.t)
      }
    }
  }
})

test('overlapping trails have independent geometry, survive sharp turns and return to their pool',()=>{
  const scene=new Scene(),facing=new Vector3(0,-1,.25).normalize()
  const pool=ribbons(scene,chargeTrails[0],new Texture())
  const path=[{x:1,y:1,z:1,t:1},{x:2,y:1,z:1,t:1.3},{x:2,y:1,z:2,t:1.7}]
  pool.draw(path,1.7,facing)
  pool.draw(path.map(p=>({...p,z:p.z+5})),1.7,facing)
  pool.finish()
  const [a,b]=scene.children
  assert.ok(a.visible&&b.visible&&a.geometry!==b.geometry)
  const v=a.geometry.attributes.position.array,w=b.geometry.attributes.position.array
  for(let i=0;i<v.length;i++)assert.ok(Math.abs(w[i]-v[i]-(i%3===2?5:0))<1e-5)
  pool.finish()
  assert.ok(!a.visible&&!b.visible)
  pool.draw(path,1.7,facing)
  pool.finish()
  assert.ok(a.visible&&!b.visible&&scene.children.length===2)
})
