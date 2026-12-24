import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase,sell} from '../web/equipment.js'
import {activateRoam,roamTick} from '../web/roaming.js'
import {clearSlows,slowed} from '../web/traits.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {mirrorBatches} from '../web/mirror-effects.js'
import * as T from '../web/lib/three.module.min.js'

const load=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const layers=load('mirror-domain')
function setup(id=1754){
  const g=new Match(heroes.find(h=>h.id===184))
  const [p,,,,,caster]=g.heroes
  Object.assign(p,{x:50,y:50,hiddenUntil:30})
  Object.assign(caster,{x:55,y:50,gold:5000,level:8})
  assert.ok(purchase(caster,indexOf(id)))
  const at=t=>{g.time=t;roamTick(g,0)}
  at(20)
  const cast=()=>assert.ok(activateRoam(g,caster))
  const badge=()=>statusList(g).find(e=>e.key==='mirrorRevealedUntil')
  return {g,p,caster,at,cast,badge}
}

test('cleanse clears the slow while sight, the original item and the warning survive a swap',()=>{
  for(const id of [1737,1754]){
    const {g,p,caster,at,cast,badge}=setup(id)
    assert.equal(g.concealed(p,1),true)
    cast()
    at(20.3)
    assert.equal(g.concealed(p,1),false)
    assert.equal(badge().label,'Revealed 2s · Slow 38%')
    assert.match(badge().detail,/38% for 0.2s/)
    assert.equal(clearSlows(p,g.time),1)
    sell(caster,0)
    at(20.4)
    assert.equal(badge().label,'Revealed 2s')
    assert.equal(badge().icon,'assets/items/'+id+'.png')
    assert.equal(badge().negative,true)
    assert.equal(badge().end,22)
    at(20.5)
    assert.equal(p.mirrorRevealedAt,20)
    assert.equal(slowed(p,g.time),true)
    caster.x=65
    at(21)
    assert.equal(slowed(p,g.time),false)
    assert.equal(badge().label,'Revealed 1s')
    assert.equal(g.concealed(p,1),false)
    at(22)
    assert.equal(badge(),undefined)
    assert.equal(g.concealed(p,1),true)
  }
})

test('late entrants get the remaining sight window without a damage pulse or slow',()=>{
  const {g,p,caster,at,cast,badge}=setup()
  caster.x=62.01
  cast()
  const field=()=>statusList({...g,player:caster}).find(e=>e.key==='mirror')
  assert.equal(field().label,'Mirror Domain ×3')
  at(21)
  assert.equal(field().label,'Mirror Domain ×1')
  at(21.5)
  assert.match(field().detail,/All damage pulses/)
  assert.equal(badge(),undefined)
  const hp=p.hp
  caster.x=62
  at(21.75)
  assert.equal(p.mirrorRevealedAt,21.75)
  assert.equal(p.hp,hp)
  assert.equal(badge().label,'Revealed 1s')
  assert.equal(slowed(p,g.time),false)
  assert.equal(g.concealed(p,1),false)
  at(22)
  assert.equal(field(),undefined)
  assert.equal(g.concealed(p,1),true)
})

test('control immunity, overlapping true sight, skipped ticks and death keep independent deadlines',()=>{
  const {g,p,caster,at,cast,badge}=setup()
  Object.assign(p,{indomitable:21,revealed:24})
  cast()
  assert.equal(badge().label,'Revealed 2s')
  assert.equal(p.revealed,24)
  at(22)
  assert.equal(p.mirrorUntil,22)
  assert.equal(slowed(p,g.time),false)
  assert.equal(badge(),undefined)
  assert.equal(g.concealed(p,1),false)
  at(95)
  cast()
  assert.ok(badge())
  g.hurt(caster,p,p.max*10,false,true)
  assert.equal(p.hp,0)
  assert.equal(badge(),undefined)
  g.respawn(p)
  assert.equal(p.revealed,0)
  assert.equal(slowed(p,g.time),false)
})

function renderer(game){
  const scene=new T.Scene()
  const render=mirrorBatches(scene,game,new T.Camera(),layers,...Array.from({length:4},()=>new T.Texture()))
  return (hidden=new Set(),visible=()=>true,reduced=false)=>{
    render(hidden,visible,h=>({x:h.x+.25,y:h.y}),reduced)
    return scene.children.filter(m=>m.visible)
  }
}

test('the APK mesh follows each target with its own UV phase and drops culled actors',()=>{
  const sources=load('sources')
  for(const key of ['prefab','mesh','huanrao','shangsheng','Glow_wenli'])
    assert.match(sources['mirror-domain/'+key].sha256,/^[a-f0-9]{64}$/)
  const {part,spin}=layers.orbit
  assert.equal(part.name,'ms_miyue_CPmj_zf_005')
  assert.equal(part.position.length,297*3)
  assert.equal(part.rgba.length,297*4)
  assert.ok(Math.abs(spin+100*Math.PI/180)<1e-6)
  const {g,p,cast,at}=setup()
  const render=renderer(g)
  assert.equal(render().length,0)
  cast()
  const other=Object.assign(g.heroes[1],{x:52,y:52})
  at(20.25)
  at(20.6)
  const rings=()=>render().filter(m=>m.name===part.name)
  const [a,b]=rings()
  assert.notEqual(a.material.map.offset.x,b.material.map.offset.x)
  assert.notEqual(a.material.alphaMap,b.material.alphaMap)
  assert.equal(a.position.x,p.x+.25)
  assert.equal(b.position.z,other.y)
  assert.equal(render(new Set([p]),h=>h!==other).length,0)
  assert.equal(rings()[0]===a,true)
  const still=render(undefined,undefined,true)
  assert.equal(still.length,4)
  assert.ok(still.every(m=>m.material.alphaMap.offset.x===0))
  p.hp=other.hp=0
  assert.equal(render().length,0)
})

test('seeking across a cleanse replays the same gold spiral and particle batch',()=>{
  const {g,p,cast,at}=setup()
  beginRecording(g)
  at(20.1)
  cast()
  captureFrame(g,true)
  at(20.3)
  clearSlows(p,g.time)
  captureFrame(g,true)
  at(20.4)
  captureFrame(g,true)
  at(22.1)
  captureFrame(g,true)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const render=renderer(game)
  function pose(t){
    seek(t,0)
    return render().map(m=>[m.name,m.material.opacity,m.quaternion.toArray(),m.material.map.offset.x,
      m.userData.particleBatch&&Array.from(m.geometry.attributes.color.array.slice(0,m.geometry.drawRange.count/6*16))])
  }
  const after=pose(20.4)
  assert.equal(after.length,3)
  assert.equal(game.player.mirrorUntil,0)
  assert.equal(game.player.mirrorSource,1754)
  assert.deepEqual(pose(22.1),[])
  assert.deepEqual(pose(20),[])
  assert.equal(pose(20.2).length,3)
  assert.equal(game.player.mirrorUntil,20.6)
  assert.deepEqual(pose(20.4),after)
})
