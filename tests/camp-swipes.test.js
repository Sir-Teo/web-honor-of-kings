import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/lib/three.module.min.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {refreshCamps} from '../web/practice.js'
import {campPools} from '../web/camp-effects.js'
import {campSwipes as art} from '../web/assets/camp-swipes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

function scene(buff,slow=0,practice=false){
  const g=practice?new Match(heroes[1],{auto:false},null,heroes,null,'Standard',null,heroes[0]):new Match(heroes[0])
  const u=g.player,m=g.camps.find(c=>c.buff===buff)
  g.time=30
  g.golem(m,0)
  Object.assign(u,{x:m.x+2,y:m.y})
  Object.assign(m,{aggro:u,coldAttack:slow,coldUntil:31})
  g.golem(m,0)
  const {aim,at}=m.monsterStrike
  const advance=t=>{g.time=t;g.golem(m,0)}
  return {g,u,m,advance,aim,at}
}

function renderer(high=true){
  const stage=new T.Scene(),camera=new T.PerspectiveCamera()
  const maps={blade:new T.Texture(),streak:new T.Texture(),ring:new T.Texture()}
  if(high)maps.star=new T.Texture()
  const draw=campPools(stage,camera,maps)
  return (g,reduced=false,hidden=[],visible=true)=>{
    draw(g,()=>visible,reduced,new Set(hidden))
    return stage.children.filter(m=>m.visible)
  }
}

for(const buff of ['spiketail','firebeak']){
  test(buff+' snapshots its cast at aim even on a miss, and never on an interrupted windup',()=>{
    const {g,u,m,advance,aim,at}=scene(buff,.2)
    const x=u.x,y=u.y
    assert.ok(Math.abs(aim-30-.156/.8)<1e-8)
    advance(aim-.001)
    assert.equal(g.fx.length,0)
    advance(aim)
    u.y+=2
    advance(at)
    assert.equal(u.hp,u.max)
    assert.equal(g.fx.length,1)
    const [f]=g.fx
    assert.equal(f.kind,'campSwipe')
    assert.equal(f.start,aim)
    assert.equal(f.scale,1.25)
    assert.deepEqual(f.p,{x:m.x,y:m.y})
    assert.deepEqual(f.end,buff==='firebeak'?{x,y}:f.p)
    assert.deepEqual([f.dx,f.dy],[1,0])
    const other=scene(buff)
    other.m.stun=31
    other.advance(other.aim)
    assert.equal(other.g.fx.length,0)
  })
}

test('simultaneous Spiketail slashes retain independent texture offsets and clean up on a reset',()=>{
  const {g,aim,m,advance}=scene('spiketail',0,true)
  advance(aim)
  const f=g.fx.find(e=>e.kind==='campSwipe')
  g.fx.push({...f,start:aim+.1,dx:0,dy:1})
  g.time=aim+.2
  const draw=renderer()
  const [a,b]=draw(g)
  assert.equal(a.geometry.index.count,720)
  assert.notEqual(a.material.map,b.material.map)
  assert.ok(Math.abs(a.material.map.offset.x-art.blade.frames[6][0])<1e-7)
  assert.ok(Math.abs(b.material.map.offset.x-art.blade.frames[3][0])<1e-7)
  assert.notEqual(a.position.z,b.position.z)
  assert.equal(draw(g,true).length,0)
  assert.equal(draw(g,false,[m]).length,0)
  assert.equal(draw(g,false,[],false).length,0)
  assert.equal(draw(g).length,2)
  assert.ok(refreshCamps(g))
  assert.equal(draw(g).length,0)
})

test('Fire Beak preserves both anchors on a replay seek and hides target layers in fog',()=>{
  const {g,u,m,aim,advance}=scene('firebeak')
  beginRecording(g)
  advance(aim)
  captureFrame(g,true)
  const draw=renderer(),eco=renderer(false)
  const names=nodes=>nodes.map(n=>n.name).sort()
  const all=['camp-ring','camp-star','camp-streak']
  g.time=aim+.15
  assert.deepEqual(names(draw(g)),[])
  g.time=aim+.2
  assert.deepEqual(names(draw(g)),['camp-streak'])
  g.time=aim+.25
  assert.deepEqual(names(draw(g)),all)
  assert.deepEqual(names(draw(g,false,[u])),['camp-streak'])
  assert.deepEqual(names(draw(g,false,[m])),[])
  assert.deepEqual(names(draw(g,true)),['camp-ring'])
  assert.deepEqual(names(eco(g)),['camp-ring','camp-streak'])
  const pose=draw(g).map(n=>[n.name,n.position.toArray(),n.scale.toArray(),n.material.opacity])
  advance(aim+.6)
  captureFrame(g,true)
  assert.deepEqual(draw(g),[])
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  seek(aim+.6,0)
  assert.deepEqual(draw(game),[])
  seek(aim+.25,0)
  assert.deepEqual(draw(game).map(n=>[n.name,n.position.toArray(),n.scale.toArray(),n.material.opacity]),pose)
  seek(aim-.01,0)
  assert.deepEqual(draw(game),[])
})
