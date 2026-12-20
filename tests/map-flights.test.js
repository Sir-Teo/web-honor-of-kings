import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {mapFlights} from '../web/spell-recording.js'

function record(distance=50,miss=false){
  const luban=heroes.find(h=>h.id===112)
  const g=new Match(heroes.find(h=>h.id===169),{},null,[luban,...heroes.filter(h=>h!==luban)])
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const a=g.player,b=g.heroes[5]
  assert.equal(b.hero.id,112)
  Object.assign(a,{x:20,y:50,ranks:[1,1,1]})
  Object.assign(b,{x:20+distance,y:50,ranks:[1,1,1]})
  beginRecording(g)
  assert.ok(g.cast(a,2,{x:1,y:0}))
  assert.ok(g.cast(b,1,{x:-1,y:0}))
  for(let i=0;i<180;i++){
    if(i===24){
      if(miss){a.y=33;b.y=67}
      if(distance>14)assert.ok(g.cast(b,2,{x:0,y:1}))
    }
    g.tick(1/30)
    captureFrame(g)
  }
  const track=structuredClone(finishRecording(g).field)
  const flights=mapFlights(track,g.heroes)
  return {g,track,flights,...fieldPlayback(g,track)}
}

function sample(flights,t){
  const rows=[]
  flights.draw(t,{
    projectile:(s,r)=>rows.push([r?'rocket':'arrow',s.u.team,s.x,s.y,s.dx,s.dy]),
    support:s=>rows.push(['ship',s.team,s.x,s.y]),
    struck:f=>rows.push(['hit',f.mapHit.team,f.mapHit.x,f.mapHit.y])
  })
  return rows
}

test('the overview and 3D replay agree between simulation steps, on contact and after rewind',()=>{
  const {flights,game,seek,track}=record()
  assert.deepEqual(flights.events.map(e=>e.caster).sort(),[0,5])
  assert.equal(flights.icons.includes('rocket-red'),true)
  assert.equal(flights.icons.includes('track-blue'),true)
  const contacts=track.events.filter(e=>e.mapHit)
  assert.equal(contacts.length,2)
  for(const t of [0,1.05,2.5,1.37,5,...contacts.map(e=>e.at),.02,1.05]){
    seek(t,5)
    const expected=[]
    for(const s of game.sunArrows)expected.push(['arrow',s.u.team,s.x,s.y,s.dx,s.dy])
    for(const s of game.rockets)expected.push(['rocket',s.u.team,s.x,s.y,s.dx,s.dy])
    for(const s of game.airships)expected.push(['ship',s.team,s.x,s.y])
    for(const f of game.fx)if(f.mapHit)expected.push(['hit',f.mapHit.team,f.mapHit.x,f.mapHit.y])
    assert.deepEqual(sample(flights,t).sort(),expected.sort())
  }
  for(const {caster,at,camera} of flights.events){
    const impact=contacts.find(f=>f.mapHit.team===game.heroes[caster].team)
    assert.ok(camera(at))
    assert.equal(camera(at-.01),undefined)
    assert.deepEqual(camera(impact.at),impact.mapHit)
    assert.deepEqual(camera(impact.at+1),impact.mapHit)
    assert.equal(camera(impact.at+1.5),undefined)
    const [,team,x,y]=sample(flights,1).find(([type,side])=>side===impact.mapHit.team&&type!=='ship')
    assert.deepEqual([team,camera(1).x,camera(1).y],[impact.mapHit.team,x,y])
  }
})

test('misses and close hits have no long-shot jump, and old tracks work without contact data',()=>{
  const short=record(12)
  assert.equal(short.flights.events.length,0)
  assert.equal(short.track.events.filter(f=>f.mapHit).length,2)
  const miss=record(50,true)
  assert.equal(miss.flights.events.length,0)
  assert.ok(!miss.flights.icons.includes('struck'))
  const {g,track,flights}=record()
  for(const f of track.events)delete f.mapHit
  const legacy=mapFlights(track,g.heroes)
  assert.equal(legacy.events.length,0)
  assert.deepEqual(sample(legacy,1),sample(flights,1))
  assert.deepEqual(sample(mapFlights(),1),[])
})
