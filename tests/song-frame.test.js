import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {songFrame,songRings,trailPositions} from '../web/song-frame.js'
import {sampleTrail} from '../web/note-trail.js'
import {songImpact} from '../web/song-effects.js'
import {frameMotion} from '../web/frame-motion.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {skillDetails} from '../web/skill-details.js'
import {statusList} from '../web/status-list.js'
import {songStats} from '../web/cai-yan.js'

const tracks=JSON.parse(readFileSync(new URL('../web/assets/song-tracks.json',import.meta.url)))
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b)
for(const low of [false,true]){
  const assets={low,tracks}
  function rings(slot,t,reduced=false){
    const layers={}
    songRings(assets,slot,t,t%.5,8,reduced,(key,width,y,angle,alpha,rgb)=>layers[key]={width,y,angle,alpha,rgb})
    return layers
  }
  test('Hymn entry and sustained area follow separate clocks, eco='+low,()=>{
    const a=rings(0,.5)
    near(a.hymn.angle,-Math.PI/4)
    assert.ok(!rings(0,1).hymn)
    assert.equal(!!a.pulse,!low)
    assert.ok(rings(0,2.95).edge.alpha<a.edge.alpha)
    assert.deepEqual(rings(0,3),{})
    assert.ok(!rings(0,.25,true).hymn)
    near(rings(0,2).edge.width*.498,8)
    assert.ok(songFrame(assets,'heal',.06).width>3)
    assert.equal(!!songFrame(assets,'heal',.4),low)
    assert.equal(songFrame(assets,'heal',.45),undefined)
  })
  test('Tune differentiates the recurring beat, ward and five-second aura, eco='+low,()=>{
    const steady=rings(2,1.7,true)
    assert.ok(steady.tune&&!steady.beat)
    near(steady.tune.width*.498,8)
    near(rings(2,.7).beat.angle,rings(2,3.7).beat.angle)
    near(songFrame(assets,'ward',.2).angle,.4*Math.PI)
    assert.equal(songFrame(assets,'ward',.3),undefined)
    assert.deepEqual(rings(2,5),{})
  })
  test('Earworm leads with the flash and emits its second burst 80 ms later, eco='+low,()=>{
    function effect(t){
      const layers=[]
      songImpact(assets,t,2,0,false,k=>layers.push(k))
      return layers
    }
    assert.deepEqual(effect(.07),['flash'])
    assert.deepEqual(effect(.09),low?['flash']:['flash','impact'])
    assert.deepEqual(effect(.36),low?[]:['impact'])
    assert.deepEqual(effect(.88),[])
  })
}

test('Trail interpolates around corners, drains in 400ms and breaks on lost coverage',()=>{
  const points=[],life=tracks.trail.life
  near(life,.4)
  for(const [t,x,y] of [[0,0,0],[.1,1,0],[.2,2,0],[.3,2,1],[.4,2,2]])
    sampleTrail(points,t,{x,y,z:0},life)
  const array=new Float32Array(6*17)
  const center=(i,j)=>(array[6*i+j]+array[6*i+3+j])/2
  trailPositions(points,.4,life,.5,array,{x:0,y:0,z:1})
  near(center(0,1),2)
  near(center(8,0),2)
  near(center(8,1),0)
  near(center(14,0),.5)
  trailPositions(points,.6,life,.5,array,{x:0,y:0,z:1})
  near(center(16,0),2)
  near(center(8,1),2)
  sampleTrail(points,.7,{x:9,y:4,z:0},life)
  assert.equal(points.length,1)
})

function setup(){
  const g=new Match(heroes.find(h=>h.id===184)),p=g.player
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:40,y:50,ranks:[2,2,1],magic:100})
  return {g,p}
}

test('Cast values and pulses track protection changes without resampling gear',()=>{
  const {g,p}=setup()
  const [a,b]=g.heroes.slice(1,3)
  Object.assign(a,{x:42,y:50,hp:50,max:4000})
  Object.assign(b,{x:44,y:50,hp:500,max:4000})
  assert.deepEqual(skillDetails(p,0,0),['92 HP per pulse','46 for minions'])
  assert.deepEqual(skillDetails(p,1,0),['372 first hit','93 repeat hit'])
  assert.deepEqual(skillDetails(p,2,0),['135 HP per pulse','+230 both defenses'])
  g.cast(p,0)
  g.cast(p,2)
  p.magic=0
  g.tick(.03)
  const stats=()=>Object.fromEntries(songStats(p,g.time))
  assert.equal(stats()['Healing Hymn'],'5 × 92 HP')
  assert.equal(stats()['Tune of Tranquility'],'9 × 135 HP')
  assert.equal(stats().Protected,a.hero.name+' · +230 both defenses')
  a.x+=18
  g.tick(.5)
  assert.equal(stats().Protected,b.hero.name+' · +230 both defenses')
  assert.ok(statusList(g).find(s=>s.key==='song').detail.includes(stats().Protected))
  g.tick(2.1)
  assert.equal(stats()['Healing Hymn'],'All pulses sent')
  g.tick(2.5)
  assert.deepEqual(stats(),{})
})

test('Display projection advances the flight and visible bounce without mutating the note or revealing hidden targets',()=>{
  const {g,p}=setup(),hidden=new Set()
  const view=frameMotion(g,hidden)
  const a=g.add(1,'minion',{x:46,y:50},3000,0,0)
  const b=g.add(1,'minion',{x:46,y:55},3000,0,0)
  g.cast(p,1,{x:1,y:0})
  g.tick(7/30)
  function sample(){
    view.prepare(1/60)
    view.project(()=>true)
    return view.flight.notes[0]
  }
  view.capture()
  g.tick(1/30)
  const n=g.notes[0]
  near(sample().x,n.x+28/60)
  a.x=n.x+n.width+.15
  near(sample().x,n.x+.15)
  hidden.add(a)
  near(sample().x,n.x+28/60)
  hidden.clear()
  view.capture()
  g.tick(1/30)
  assert.equal(n.target,b)
  const y=n.y
  assert.ok(sample().y>n.y)
  near(n.y,y)
  hidden.add(b)
  near(sample().y,y)
})
