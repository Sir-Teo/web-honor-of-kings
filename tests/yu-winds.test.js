import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {yuEffects} from '../web/yu-effects.js'
import {Scene,Quaternion,Texture,TextureLoader} from '../web/lib/three.module.min.js'

test('rewinding through Protecting Winds restores both crossbow cells and overlapping rings',async t=>{
  t.mock.method(globalThis,'fetch',async url=>({json:()=>JSON.parse(readFileSync('web/'+url))}))
  t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture())
  const g=new Match(heroes.find(h=>h.id===174)),u=g.player,v=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:44,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:51,y:50,max:20000,hp:20000})
  const scene=new Scene(),camera={quaternion:new Quaternion()}
  const live=await yuEffects(scene,g,camera)
  function frame(draw){
    draw(new Set(),()=>true)
    return scene.children.filter(m=>m.visible).map(m=>{
      const {offset,repeat}=m.material.map
      return [m.name,...m.position.toArray(),...m.quaternion.toArray(),m.scale.x,
        m.material.opacity,offset.x,offset.y,repeat.x,repeat.y]
    })
  }
  beginRecording(g)
  assert.ok(g.cast(u,1,{x:1,y:0}))
  const samples=[]
  for(let i=0;i<66;i++){
    if(i===21)g.attack(u,v)
    g.tick(1/30)
    captureFrame(g)
    samples.push([g.time,frame(live)])
  }
  const both=samples.find(([,meshes])=>{
    const rays=meshes.filter(m=>m[0]==='Ray_a_0022')
    return new Set(rays.map(m=>m.slice(-4).join())).size===2
  })
  assert.ok(both)
  assert.equal(both[1].filter(m=>m[0]==='Circle_a_0015').length,2)
  assert.deepEqual(samples.at(-1)[1],[])
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const replay=await yuEffects(scene,game,camera)
  for(const [time,expected] of [samples.at(-1),both,samples[4],samples[52],both]){
    seek(time,0)
    const actual=frame(replay)
    assert.deepEqual(actual.map(m=>m[0]),expected.map(m=>m[0]))
    for(const [i,mesh] of actual.entries()){
      // Recorded positions and timestamps have Float32 precision.
      for(let j=1;j<mesh.length;j++)assert.ok(Math.abs(mesh[j]-expected[i][j])<1e-4,
        mesh[0]+' at '+time+' differs on channel '+j)
    }
  }
})
