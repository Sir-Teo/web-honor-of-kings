import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording,frameAt} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {advanceFlight,summon} from '../web/shadow.js'
import {shadowRecorder,shadowPathsAt} from '../web/shadow-recording.js'

test('field and map replays seek across the carrier, takeoff, landing, death and path expiry',()=>{
  for(const team of [0,1]){
    const g=new Match(heroes[0]),carrier=g.heroes[team*5]
    g.time=599
    beginRecording(g)
    Object.assign(carrier,{summonAt:600,summonUntil:660})
    g.time=600
    captureFrame(g)
    g.time=601
    const d=summon(g,carrier,2)
    captureFrame(g)
    const samples=new Map()
    let ticks=0
    while(d.flight&&ticks<500){
      g.time=601+(++ticks)/30
      advanceFlight(g,d,1/30)
      captureFrame(g)
      if(ticks%19===0||!d.flight)samples.set(g.time,structuredClone(g.paths[team]))
    }
    const landed=g.time,full=structuredClone(g.paths[team])
    d.hp=0
    g.time=landed+1
    captureFrame(g)
    g.time=661
    g.paths[team]=null
    const track=structuredClone(finishRecording(g)),{field}=track
    const marker=t=>frameAt(track,t).markers.find(m=>m.kind==='shadow')
    assert.ok(!marker(600.99))
    const partial=601.05,point=shadowPathsAt(field.shadowPaths,partial)[team].points.at(-1)
    assert.ok(Math.hypot(marker(partial).x-point.x,marker(partial).y-point.y)<.003)
    assert.ok(!marker(landed+1))
    assert.equal(field.shadowPaths.length,1)
    assert.equal(field.shadowPaths[0].heads.length,4*(ticks+1))
    assert.deepEqual(field.actors.find(a=>a.shadow).changes.flight,[601,true,landed,false])
    const {game,seek}=fieldPlayback(g,field)
    const dragon=()=>game.units.find(u=>u.shadowVanguard)
    seek(661,0)
    assert.deepEqual(game.paths,[null,null])
    seek(660.99,0)
    assert.deepEqual(game.paths[team],full)
    assert.ok(!dragon())
    for(const [t,path] of [...samples].reverse()){
      seek(t,0)
      assert.equal(dragon().flight,t<landed)
      assert.equal(marker(t).x,dragon().x)
      assert.equal(marker(t).y,dragon().y)
      assert.deepEqual(game.paths[team],path)
      assert.deepEqual(shadowPathsAt(field.shadowPaths,t),game.paths)
      const {x,y}=path.points.at(-1)
      assert.ok(Math.hypot(dragon().x-x,dragon().y-y)<.003)
      assert.equal(game.heroes[team*5].summonUntil,0)
    }
    seek(600.5,0)
    assert.equal(game.heroes[team*5].summonAt,600)
    assert.equal(game.heroes[team*5].summonUntil,660)
    assert.ok(!dragon())
    assert.deepEqual(game.paths,[null,null])
    seek(599,0)
    assert.ok(!game.heroes[team*5].summonUntil)
    delete field.shadowPaths
    const old=fieldPlayback(g,field)
    old.seek(landed,0)
    assert.deepEqual(old.game.paths,[null,null])
  }
})

test('replacing one path leaves the other team intact and repeated samples stay compact',()=>{
  const g=new Match(heroes[0]),rec=shadowRecorder()
  function cast(team,lane){
    const h=g.heroes[team*5]
    h.summonUntil=60
    summon(g,h,lane)
    rec.capture(g)
  }
  cast(0,1)
  cast(1,2)
  g.time=7
  rec.capture(g)
  cast(0,0)
  assert.deepEqual(rec.runs.map(r=>r.heads.length),[4,4,4])
  assert.deepEqual(shadowPathsAt(rec.runs,6).map(p=>p.lane),[1,2])
  assert.deepEqual(shadowPathsAt(rec.runs,7).map(p=>p.lane),[0,2])
  assert.deepEqual(shadowPathsAt(rec.runs,60).map(p=>p?.lane),[0,undefined])
})
