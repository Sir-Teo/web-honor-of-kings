import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {particleFrame,particleAngle} from '../web/particle-frame.js'

const parts=JSON.parse(readFileSync('web/assets/kaizer.json'))
const {coil,rise,aura,rate,wind}=parts.warrior

test('Invincible Warrior uses the two Mokai controllers and original vertex transparency',()=>{
  assert.equal(rate,30)
  for(const [part,start,end,frames] of [[coil,0,43,46],[rise,29,43,46],[aura,2,15,16]]){
    assert.equal(part.frames.length,frames)
    for(const [i,row] of part.frames.entries()){
      if(i<start||i>end)assert.equal(row,null)
      else assert.ok(row.length===15&&row.every(Number.isFinite))
    }
  }
  assert.deepEqual(coil.frames[0].slice(3,11),[.23529,.31379,.5,0,3,.3,0,8.74558])
  assert.ok(rise.frames[30][0]>5&&rise.frames[43][0]>7)
  // The render switch uses clip time. The dense color track begins a
  // frame later. Its first enabled sample is still fully transparent.
  assert.equal(aura.frames[2][6],0)
  assert.equal(aura.frames[3][6],.00758)
  assert.deepEqual(aura.frames.at(-1).slice(3,7),[.11029,.26369,1,.45014])
  assert.deepEqual(aura.scroll,[0,-7,3,-10])
  for(const part of [parts.coil,parts.rise,parts.pulse,parts.wind]){
    assert.equal(part.rgba.length*3,part.position.length*4)
    const alpha=part.rgba.filter((_,i)=>i%4===3)
    assert.equal(Math.min(...alpha),0)
    assert.equal(Math.max(...alpha),1)
  }
})

test('the single vortex appears on transformation and decelerates during its half-second life',()=>{
  assert.equal(wind.delay,1)
  assert.equal(wind.life,.5)
  assert.ok(particleFrame(wind,.1).width>7.5)
  assert.equal(particleFrame(wind,.5),undefined)
  assert.ok(particleAngle(wind,.1)<-1.5)
  assert.ok(Math.abs(particleAngle(wind,.5)+4.57174)<.0001)
})

import * as T from '../web/lib/three.module.min.js'
import {kaizerEffects} from '../web/kaizer-effects.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const hero=heroes.find(h=>h.id===193)
function textures(t){
  t.mock.method(globalThis,'fetch',async()=>({json:()=>parts}))
  t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
}
async function field(game){
  const scene=new T.Scene(),paint=await kaizerEffects(scene,game)
  return (hidden=[],reduced=false)=>{
    paint(new Set(hidden),()=>true,u=>u,game.time,reduced)
    return scene.children.filter(m=>m.visible&&m.userData.warrior).map(m=>{
      const {map,alphaMap,opacity,color}=m.material
      return {name:m.name,position:m.position.toArray(),rotation:m.quaternion.toArray(),scale:m.scale.toArray(),
        opacity,color:color.toArray(),uv:map.offset.toArray(),mask:alphaMap?.offset.toArray()}
    })
  }
}

test('mirror casts have independent material clocks and visibility in either draw order',async t=>{
  textures(t)
  const first={hero,hp:1,armorUntil:13,x:50,y:50},other={hero,hp:1,armorUntil:13.02,x:51,y:52}
  const g={heroes:[first,other],time:5.09,fx:[],shots:[]}
  const paint=await field(g)
  const all=paint()
  const one=paint([other]),two=paint([first])
  assert.equal(one.length,4)
  assert.deepEqual(all,[...one,...two])
  assert.notDeepEqual(one[2].mask,two[2].mask)
  g.heroes.reverse()
  assert.deepEqual(paint(),[...two,...one])
  first.hp=0
  assert.deepEqual(paint(),two)
  const reduced=paint([],true)
  assert.equal(reduced.length,3)
  assert.ok(!reduced.some(m=>m.name===parts.wind.name))
  g.time+=.1
  assert.deepEqual(paint([],true).map(m=>m.uv),reduced.map(m=>m.uv))
  assert.deepEqual(paint([other]),[])
})

test('a rewind reconstructs charge, contact, moving armor and expiry from live match clocks',async t=>{
  textures(t)
  const g=new Match(hero),p=g.player
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  beginRecording(g)
  const live=await field(g)
  const frames=[]
  for(let i=0;i<285;i++){
    if(i===4)assert.ok(g.cast(p,2,{x:1,y:0}))
    if(i===56)g.input.move={x:1,y:0}
    if(i===68)g.input.move={x:0,y:0}
    g.tick(1/30)
    captureFrame(g)
    frames.push([g.time,live()])
  }
  assert.deepEqual(frames[20][1].map(m=>m.name),[parts.coil.name,parts.pulse.name])
  assert.equal(frames[37][1].length,4)
  assert.equal(frames[102][1].length,1)
  assert.deepEqual(frames.at(-1)[1],[])
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const replay=await field(game)
  for(const [time,original] of frames.reverse()){
    seek(time,0)
    // World positions are quantized independently by the replay recorder.
    const tracks=fx=>fx.map(({position,...m})=>m).sort((a,b)=>a.name.localeCompare(b.name))
    assert.deepEqual(tracks(replay()),tracks(original),'frame at '+time)
  }
})

test('Low follows three single-particle schedules and holds the angular speed at infinite tangents',async t=>{
  textures(t)
  const {low}=parts.warrior
  assert.deepEqual([low.coil,low.rise,low.aura].map(m=>[m.delay,m.life]),[[.05,1.1],[1,.4],[.25,8.75]])
  assert.ok(Math.abs(particleAngle(low.coil,.12)-.12*low.coil.spin[0][1])<1e-6)
  const u={hero,hp:1,x:50,y:50,summoning:1,armorUntil:9}
  const game={settings:{quality:'eco'},heroes:[u],time:0,fx:[],shots:[]}
  const paint=await field(game)
  const visible=t=>{
    game.time=t
    return paint().map(m=>m.name).sort()
  }
  assert.deepEqual(visible(.04),[])
  assert.deepEqual(visible(.18),[parts.coil.name])
  assert.deepEqual(visible(.38),[parts.coil.name,parts.pulse.name].sort())
  assert.deepEqual(visible(.66),[parts.pulse.name])
  assert.deepEqual(visible(.9),[parts.coil.name,parts.pulse.name].sort())
  assert.deepEqual(visible(1.2),[parts.rise.name,parts.pulse.name].sort())
  assert.deepEqual(visible(8.75),[parts.pulse.name])
  assert.deepEqual(visible(9),[])
  for(let i=0;i<270;i++){
    game.time=i/30
    for(const m of paint()){
      assert.ok(m.rotation.every(Number.isFinite))
      assert.ok(m.scale.every(Number.isFinite))
      assert.notEqual(m.name,parts.wind.name)
    }
  }
})
