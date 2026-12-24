import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {commonSkills} from '../web/common.js'
import {purifyHint} from '../web/purify.js'
import {purifyBatches} from '../web/purify-effects.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const read=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const data=read('purify'),geometry=read('buff-spells').arc

function setup(){
  const g=new Match(heroes.find(h=>h.id===169))
  g.time=20
  Object.assign(g.player,{common:'cleanse',x:50,y:50})
  return {g,u:g.player}
}

test('Purify names active penalties and reports what it actually removed',()=>{
  const {g,u}=setup()
  Object.assign(u,{slow:21,imperil:22,wounded:19,dagger:{until:20},holyMark:{until:21},
    hunters:new Map([[1,{life:u.life-1,left:2}]]),mark:{until:21,left:0}})
  assert.deepEqual(purifyHint(g,u),{detail:'Remove slow · Imperil +1'})
  u.slow=0
  assert.equal(purifyHint(g,u).detail,'Remove Imperil · Holy Mark')
  Object.assign(u,{frozen:21,stun:21,silence:22})
  assert.equal(purifyHint(g,u).detail,'Frozen · 2.0s to clear')
  assert.ok(g.useCommon(u))
  const receipt=()=>statusList(g).find(s=>s.key==='purifyUntil')?.detail
  assert.match(receipt(),/^Cleared Freeze, Silence, Imperil, Holy Mark\. Immune/)
  assert.ok(!u.frozen&&!u.silence&&!u.imperil&&!u.holyMark)
  g.time=u.purifyUntil
  assert.equal(receipt(),undefined)
  g.time=u.commonReady
  assert.ok(g.useCommon(u))
  assert.match(receipt(),/^Immune/)
})

function graphics(game,eco=false){
  const scene=new T.Scene(),texture=()=>new T.Texture()
  const draw=purifyBatches(scene,game,new T.Camera(),geometry,data,texture(),texture(),texture(),!eco&&texture())
  return (reduced=false,hidden=new Set(),visible=()=>true)=>{
    draw(hidden,visible,u=>({x:u.x+1,y:u.y+2}),reduced,()=>.75)
    return scene.children.filter(m=>m.visible)
  }
}

test('Purify follows the displayed airborne hero, respects sight and clears every pool',()=>{
  const {g,u}=setup(),draw=graphics(g)
  assert.ok(g.useCommon(u))
  g.time+=.1
  const meshes=draw()
  const spark=meshes.find(m=>m.name==='Purify sparks')
  assert.equal(spark.geometry.drawRange.count,26*6)
  assert.equal(meshes.length,5)
  const arc=meshes.find(m=>m.name===geometry.name)
  assert.deepEqual(arc.position.toArray(),[51,data.arc.position[1]+.75,52])
  assert.ok(meshes.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)))
  assert.deepEqual(draw(false,new Set([u])),[])
  assert.deepEqual(draw(false,new Set(),()=>false),[])
  assert.equal(graphics(g,true)().length,4)
  assert.deepEqual(draw(true).map(m=>m.name),[geometry.name,geometry.name])
  u.x+=3
  g.time=21.4
  assert.equal(draw().length,2)
  assert.equal(arc.position.x,54)
  u.hp=0
  assert.deepEqual(draw(),[])
  u.hp=10
  g.time=21.5
  assert.deepEqual(draw(),[])
})

test('all common buff clocks survive field replay, including reverse seeks through a Purify burst',()=>{
  const {g}=setup()
  const spells=['cleanse','sprint','frenzy','smite']
  spells.forEach((name,i)=>g.heroes[i].common=name)
  beginRecording(g)
  g.time=20.1
  spells.forEach((name,i)=>{
    const {timer,duration}=commonSkills[name]
    g.heroes[i][timer]=g.time+duration
  })
  captureFrame(g,true)
  g.time=20.25
  captureFrame(g,true)
  g.time=22
  captureFrame(g,true)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const draw=graphics(game)
  const pose=t=>{
    seek(t,0)
    return draw().map(m=>m.userData.particleBatch?[m.name,...['position','uv','color'].map(key=>
      Array.from(m.geometry.attributes[key].array.slice(0,m.geometry.drawRange.count*2)))]:
      [m.name,m.position.toArray(),m.quaternion.toArray(),m.scale.toArray(),m.material.opacity])
  }
  const first=pose(20.25)
  assert.equal(first.length,5)
  spells.forEach((name,i)=>{
    const {timer,duration}=commonSkills[name]
    assert.equal(game.heroes[i][timer],20.1+duration)
  })
  assert.deepEqual(pose(22),[])
  assert.deepEqual(pose(20),[])
  assert.deepEqual(pose(20.25),first)
})
