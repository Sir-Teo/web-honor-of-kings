import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording,matchesReport,frameAt} from '../web/map-recording.js'
import {recordMatch,recent,snapshot,restoreReport} from '../web/history.js'
import {loadReplay} from '../web/replay-store.js'

function game(){
  const g=new Match(heroes[0])
  Object.assign(g.player,{x:20,y:30})
  beginRecording(g)
  return g
}

test('signed spring coordinates survive packing, interpolation and seeking on both teams',()=>{
  const g=new Match(heroes[0])
  g.score=[32768,65535]
  beginRecording(g)
  const starts=g.heroes.map(u=>({x:u.x,y:u.y}))
  g.time=.2
  for(const u of g.heroes){
    u.x+=u.team?-.9:.9
    u.y+=u.team?.9:-.9
  }
  const track=structuredClone(finishRecording(g))
  for(const t of [.2,.1,0]){
    const frame=frameAt(track,t)
    assert.deepEqual(frame.score,g.score)
    for(const [i,u] of frame.heroes.entries()){
      const step=(g.heroes[i].team?-1:1)*.9*t/.2
      assert.ok(Math.abs(u.x-starts[i].x-step)<.006)
      assert.ok(Math.abs(u.y-starts[i].y+step)<.006)
    }
  }
})

test('interpolate movement but keep recalls, deaths and revivals on their exact frames',()=>{
  const g=game(),p=g.player
  const step=(t,x,hp=p.max)=>{
    g.time=t
    Object.assign(p,{x,hp})
    captureFrame(g)
  }
  p.recall=5
  step(.2,21,1)
  step(.4,78)
  step(.6,79,0)
  step(.8,80)
  g.time=.81
  const track=structuredClone(finishRecording(g))
  assert.equal(track.times.length,6)
  const player=t=>frameAt(track,t).heroes[0]
  assert.equal(player(.1).x,20.5)
  assert.equal(player(.3).hp,1)
  assert.equal(player(.3).recall,true)
  assert.equal(player(.39).x,21)
  assert.equal(player(.5).x,78)
  assert.equal(player(.75).hp,0)
  assert.equal(player(.81).x,80)
  assert.equal(player(999).hp,255)
  assert.ok(matchesReport(track,g))
  assert.ok(!matchesReport({...track,data:track.data.slice(1)},g))
  assert.ok(!matchesReport({...track,ids:[...track.ids].reverse()},g))
  assert.equal(finishRecording(g),undefined)
})

test('include hidden opponents, lane armies, camps, pit transitions and scores at combat boundaries',()=>{
  const g=game()
  g.time=290
  const wave=g.add(1,'minion',{x:55,y:60},100,10,5)
  wave.shadowVanguard=wave.vanguard=true
  Object.assign(g.bosses[1],{hp:300,dark:true})
  g.camps[0].hp=100
  captureFrame(g)
  g.time+=.03
  g.hurt(g.player,g.heroes[5],1e6)
  captureFrame(g)
  g.time+=.03
  g.hurt(g.player,g.defenses.at(-1),1e6)
  captureFrame(g)
  g.time=1200
  g.bosses[1].hp=wave.hp=0
  g.storm.hp=10
  const track=finishRecording(g)
  assert.equal(track.times.length,5)
  assert.equal(frameAt(track,290).heroes[5].hp,255)
  assert.deepEqual(frameAt(track,290).markers.map(u=>u.kind).sort(),['golem','shadow','tyrant-dark'])
  assert.deepEqual(frameAt(track,290.04).score,[1,0])
  assert.equal(frameAt(track,290.04).heroes[5].hp,0)
  assert.equal(frameAt(track,290.04).defenses.at(-1).hp,255)
  assert.equal(frameAt(track,291).defenses.at(-1).hp,0)
  assert.deepEqual(frameAt(track,1200).markers.map(u=>u.kind).sort(),['golem','storm'])
})

test('practice and historical reports have no synthetic replay, new reports work without IndexedDB',async()=>{
  const g=game()
  g.time=20
  g.winner=0
  assert.equal(restoreReport(snapshot(g)).replayKey,undefined)
  recordMatch(g)
  const [report]=recent()
  assert.ok(report.replayKey)
  assert.ok(matchesReport(await loadReplay(report.replayKey),report))
  const practice=new Match(heroes[1])
  practice.practice=true
  beginRecording(practice)
  captureFrame(practice)
  assert.equal(finishRecording(practice),undefined)
})

test('thin long recordings while keeping opening and exact final state',()=>{
  const g=game()
  for(let i=1;i<=15000;i++){
    g.time=i/5
    captureFrame(g)
  }
  g.bases[0].hp=0
  const track=finishRecording(g)
  assert.ok(matchesReport(track,g))
  assert.ok(track.times.length<12000)
  assert.equal(track.times[0],0)
  assert.equal(frameAt(track,g.time).defenses[0].hp,0)
})

test('a replay shows health loss between map samples on the exact contact tick',()=>{
  const g=game(),u=g.player
  const start=u.hp
  g.time=1/30
  g.hurt(g.heroes[5],u,1000,false,true)
  captureFrame(g)
  g.time=2/30
  u.max*=2
  captureFrame(g)
  g.time=.2
  const track=structuredClone(finishRecording(g))
  assert.deepEqual([...track.times],[0,.2])
  for(const [time,ratio] of [[2/30,(start-1000)/u.max],[0,1],[1/30,(start-1000)/start]]){
    const hero=frameAt(track,time).heroes[0]
    assert.equal(hero.hp,Math.ceil(255*ratio))
    assert.equal(hero.hpFraction,ratio)
  }
  delete track.field
  assert.equal(frameAt(track,1/30).heroes[0].hp,255)
})
