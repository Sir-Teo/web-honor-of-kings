import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase,sell} from '../web/equipment.js'
import {activateRoam,roamTick} from '../web/roaming.js'
import {clearSlows,slowed} from '../web/traits.js'
import {incomingHits,incomingFire,rescueForecast} from '../web/team-aid.js'
import {windsThreat} from '../web/defensive-skills.js'
import {flashThreat} from '../web/flash-danger.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {mirrorBatches,scanBatches} from '../web/mirror-effects.js'
import * as T from '../web/lib/three.module.min.js'

const load=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const layers=load('mirror-domain')
function setup(id=1754,hero=184){
  const g=new Match(heroes.find(h=>h.id===hero))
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

test('the last contact accepts late entrants once and denies the miss refund',()=>{
  const {g,p,caster,at,cast,badge}=setup()
  caster.x=62.01
  cast()
  const field=()=>statusList({...g,player:caster}).find(e=>e.key==='mirror')
  assert.equal(field().label,'Mirror Domain ×3')
  at(21)
  assert.equal(field().label,'Mirror Domain ×1')
  at(21.5)
  assert.match(field().detail,/Final sweep/)
  assert.equal(badge(),undefined)
  const hp=p.hp
  caster.x=62
  at(21.75)
  assert.equal(p.mirrorRevealedAt,21.75)
  assert.ok(p.hp<hp)
  const after=p.hp
  assert.equal(badge().label,'Revealed 1s · Slow 38%')
  assert.equal(p.mirrorUntil,22)
  assert.equal(g.concealed(p,1),false)
  caster.x=62.01
  at(21.8)
  caster.x=62
  at(21.9)
  assert.equal(p.hp,after)
  at(22)
  assert.equal(g.roaming[caster.team].ready,95)
  assert.equal(slowed(p,g.time),false)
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

test('each half-second sweep hits a target only once even after a cleanse or a brief exit',()=>{
  for(const id of [1737,1754]){
    const {g,p,caster,at,cast}=setup(id)
    const start=1865/30
    at(start)
    const hits=[]
    g.hurt=(u,h,damage,magic,pure,secondary,cause)=>{
      assert.equal(u,caster)
      assert.equal(h,p)
      assert.equal(damage,h.hp*.03)
      assert.deepEqual([magic,pure,secondary,cause],[true,false,true,'Mirror Domain'])
      h.hp-=damage
      hits.push(g.time)
    }
    cast()
    clearSlows(p,start)
    caster.x=63
    at(1866/30)
    caster.x=62
    at(1879/30)
    assert.equal(slowed(p,g.time),false)
    for(let tick=1880;tick<=1925;tick++)at(tick/30)
    assert.deepEqual(hits,[1865,1880,1895,1910].map(t=>t/30))
    assert.equal(caster.mirror,null)
    assert.equal(caster.mirrorEnd,0)
  }
})

test('an untargetable or invulnerable hero cannot be scouted until protection expires',()=>{
  for(const key of ['untargetableUntil','invulnerable']){
    const {g,p,caster,at,cast,badge}=setup()
    const hp=p.hp
    p[key]=20.25
    cast()
    at(20.2)
    assert.equal(badge(),undefined)
    assert.equal(g.concealed(p,caster.team),true)
    assert.equal(p.hp,hp)
    at(20.25)
    assert.ok(badge())
    assert.ok(p.hp<hp)
    assert.equal(p.mirrorUntil,20.5)
    assert.equal(p.mirrorRevealedAt,20.25)
    assert.equal(g.concealed(p,caster.team),false)
  }
})

test('a new caster life cannot keep scanning or take away the refund on an empty cast',()=>{
  const {g,p,caster,cast,at}=setup()
  caster.x=63
  cast()
  caster.life++
  caster.x=50
  at(20.25)
  assert.equal(caster.mirror,null)
  assert.equal(caster.mirrorEnd,0)
  assert.ok(!p.mirrorRevealedUntil)
  assert.equal(g.roaming[caster.team].ready,38.75)
  at(21)
  assert.equal(g.roaming[caster.team].ready,38.75)
})

function scanner(game){
  const scene=new T.Scene()
  const render=scanBatches(scene,game,new T.Camera(),layers.scan,...Array.from({length:3},()=>new T.Texture()))
  return (hidden=new Set(),reduced=false)=>{
    render(hidden,()=>true,h=>h,reduced)
    return scene.children.filter(m=>m.visible)
  }
}

test('Radiance caster mesh, scrolling bands and impact lights follow the visible caster across all four sweeps',()=>{
  const {g,p,caster,at,cast}=setup()
  const scan=scanner(g),{part,flash,edge}=layers.scan
  assert.equal(part.name,'ms_CPmj_WF_gty_008')
  assert.equal(part.position.length,116*3)
  assert.equal(flash.life,.22)
  assert.equal(edge.life,2)
  assert.equal(scan().length,0)
  cast()
  for(let tick=0;tick<4;tick++){
    at(20.1+tick*.5)
    const active=scan(),light=active.find(m=>m.userData.particleBatch)
    assert.equal(light.geometry.drawRange.count,12)
    assert.deepEqual(scan(new Set([caster])),[])
    caster.x+=.3
    at(20.3+tick*.5)
    const bands=scan().filter(m=>m.name===part.name)
    assert.equal(light.geometry.drawRange.count,6)
    // The line fades out at 89.7% of its lifetime, ahead of the mist.
    assert.equal(bands.length,tick===3?1:2)
    assert.equal(bands[0].position.x,caster.x)
    if(tick<3){
      assert.notEqual(bands[0].material.alphaMap.offset.y,bands[1].material.alphaMap.offset.y)
      assert.notEqual(bands[0].material.map,bands[1].material.map)
    }
    const still=scan(new Set([p]),true)
    assert.equal(still.length,3)
    assert.ok(bands.every(m=>m.material.alphaMap.offset.length()===0))
  }
  at(22)
  assert.deepEqual(scan(),[])
})

test('a missed sweep still replays with the same caster position and UV phase on a reverse seek',()=>{
  const {g,caster,cast,at}=setup()
  caster.x=65
  beginRecording(g)
  at(20.1)
  cast()
  captureFrame(g,true)
  caster.x=67
  at(20.4)
  captureFrame(g,true)
  at(22.1)
  captureFrame(g,true)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const scan=scanner(game)
  function sample(t){
    seek(t,0)
    return scan().filter(m=>m.name===layers.scan.part.name).map(m=>[m.position.x,m.scale.x,
      m.material.opacity,...m.material.alphaMap.offset.toArray()])
  }
  const pose=sample(20.4)
  assert.equal(pose.length,2)
  assert.equal(pose[0][0],67)
  assert.deepEqual(sample(22.1),[])
  assert.deepEqual(sample(20),[])
  assert.deepEqual(sample(20.4),pose)
})

test('Consort Yu tracks repeated Mirror Domain sweeps without casting Winds on magic damage',()=>{
  const {g,p,caster,at,cast}=setup(1754,174)
  p.ranks[1]=1
  caster.revealed=25
  cast()
  for(let tick=6;tick<15;tick++){
    at(20+tick/30)
    const hits=incomingHits(g,p)
    assert.ok(hits.length&&hits.every(h=>h.source===caster.mirror))
    assert.equal(windsThreat(g,p,1/30),undefined)
  }
})

test('Flash and Rescue forecast visible sweeps without leaking the caster or consuming a hit',()=>{
  const {g,p,caster,at,cast}=setup()
  Object.assign(p,{hp:8000,max:8000,shield:0,shroud:23,hymnReady:25})
  caster.revealed=25
  cast()
  at(20.2)
  const hp=p.hp
  const hits=incomingHits(g,p)
  assert.deepEqual(hits.map(hit=>[hit.item,hit.at]),[['Mirror Domain',20.5],['Mirror Domain',21]])
  assert.equal(flashThreat(g,{x:42,y:50}).label,'Clears Mirror Domain')
  assert.equal(flashThreat(g,{x:43,y:50}).label,'In Mirror Domain')
  const forecast=incomingFire(g,p)
  const shield=rescueForecast(g,p,1000)
  assert.ok(shield.absorbed>forecast.hpLoss)
  assert.equal(p.hp,hp)
  assert.equal(caster.mirror.next,20.5)
  Object.assign(caster,{revealed:0,hiddenUntil:24})
  assert.equal(incomingHits(g,p),undefined)
  assert.equal(flashThreat(g,{x:42,y:50}),undefined)
  caster.hiddenUntil=0
  at(20.5)
  at(21)
  assert.equal(p.hp,forecast.health)
  assert.equal(p.shroud,23)
})

test('a pending first touch can follow immunity but cannot extend past the field deadline',()=>{
  const {g,p,caster,cast,at}=setup()
  caster.revealed=25
  p.untargetableUntil=20.3
  cast()
  assert.deepEqual(incomingHits(g,p).map(h=>h.at),[20.3,20.5])
  at(20.3)
  assert.deepEqual(incomingHits(g,p).map(h=>h.at),[20.5,21])
  at(21.5)
  assert.equal(incomingHits(g,p),undefined)
  assert.equal(flashThreat(g,{x:42,y:50}),undefined)
})

test('new arrivals avoid retroactive hits when the clock skips whole sweeps',()=>{
  for(const time of [21.75,22]){
    const {g,p,caster,cast,at}=setup()
    caster.x=63
    cast()
    let hits=0
    g.hurt=()=>hits++
    caster.x=62
    at(time)
    assert.equal(hits,time===22?0:1)
    at(22)
    assert.equal(g.roaming[1].ready,time===22?38.75:95)
  }
})
