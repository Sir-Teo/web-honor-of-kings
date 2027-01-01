import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/lib/three.module.min.js'
import {tyrantClaws as art} from '../web/assets/tyrant-claws.js'
import {clawEffects} from '../web/tyrant-claws.js'
import {riverTick} from '../web/river.js'
import {monsterContact} from '../web/monster-motion.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const near=(a,b,tolerance=1e-5)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)
function setup(){
  const scene=new T.Scene(),edge=new T.Texture(),mask=new T.Texture()
  const claws=clawEffects(scene,edge,mask)
  function frame(b,t){
    claws.draw(b,t)
    claws.finish()
    return scene.children.filter(m=>m.visible)
  }
  return {frame,mask,edge,scene}
}

test('the two mobile Tyrant swipes keep the same claw mesh but independent UV and color curves',()=>{
  assert.equal(art.mesh.index.length,240)
  assert.equal(art.mesh.rgba.length,55*4)
  assert.equal(art.mesh.uv.length,55*2)
  assert.deepEqual(art.swings.map(a=>a.edge.frames.length),[15,21])
  for(const {edge,trail,forward,shade} of art.swings){
    assert.equal(forward,1.1)
    assert.equal(edge.rate,30)
    assert.equal(trail.rate,30)
    near(shade.delay,.28)
    near(shade.life,.6)
    assert.equal(edge.frames[9][4],1)
    assert.equal(trail.frames[9][4],0)
    assert.equal(edge.frames.at(-1)[4],0)
    assert.ok(edge.frames[4][0]!==trail.frames[4][0])
  }
  assert.notDeepEqual(art.swings[0].edge.frames[9],art.swings[1].edge.frames[9])
})

test('Eco follows the claw on either side through turns, slowed attacks and canceled swings',()=>{
  const {frame,edge,mask,scene}=setup()
  const b={hp:1,buff:'tyrant',x:3,y:8,attackAt:240,action:'Atk1'}
  for(const face of [{x:0,y:1},{x:1,y:0},{x:-.6,y:.8}])for(const swing of [0,1])for(const scale of [1,1.5]){
    Object.assign(b,{face,swing,next:240+2*scale})
    const [m]=frame(b,monsterContact(b))
    const x=m.position.x-b.x,z=m.position.z-b.y
    const side=x*face.y-z*face.x,forward=x*face.x+z*face.y
    assert.ok(swing?side>0:side<0)
    near(forward,1.1+art.swings[swing].edge.pos[2])
    assert.equal(m.geometry.index.count,240)
    assert.equal(m.material.map,edge)
    near(edge.offset.x,.19)
    assert.equal(m.material.alphaMap,mask)
    frame(b,240+.3*scale)
    near(mask.offset.x,.66318)
    near(m.material.opacity,1)
    for(const stop of [{hp:0},{action:'Spell1'},{buff:'overlord'},{attackAt:null}]){
      assert.deepEqual(frame({...b,...stop},240+.2*scale),[])
    }
    assert.deepEqual(frame(b,240+.65*scale),[])
  }
  assert.equal(scene.children.length,1)
})

test('seeking a recorded Tyrant swing restores its facing and material time without a live target',()=>{
  const g=new Match(heroes[0]),b=g.bosses[1],p=g.player
  beginRecording(g)
  function record(t){
    g.time=t
    riverTick(g,b,0)
    captureFrame(g)
  }
  record(240)
  Object.assign(p,b.spawn,{x:b.x+3})
  b.aggro=p
  record(241)
  record(241.3)
  record(242)
  p.x=b.x-3
  record(243)
  record(243.3)
  record(244)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const {frame}=setup()
  for(const [time,index,direction] of [[243.3,1,-1],[241.3,0,1],[243.3,1,-1]]){
    seek(time,0)
    const boss=game.bosses[1]
    const [m]=frame(boss,time)
    assert.equal(boss.swing,index)
    near(boss.face.x,direction,.001)
    near(m.material.alphaMap.offset.x,art.swings[index].edge.frames[9][0])
    near(m.material.opacity,1)
    seek(time+.6,0)
    assert.deepEqual(frame(boss,time+.6),[])
  }
})
