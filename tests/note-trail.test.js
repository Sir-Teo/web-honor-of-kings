import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {noteRelease,noteTrailLife,notePoint,sampleNote} from '../web/note-trail.js'
import {sampleNoteOrigin} from '../tools/shot-origins.mjs'
import {noteOrigin} from '../web/assets/shot-origins.js'
import {requestSkill} from '../web/skill-buffer.js'
import {trailPositions} from '../web/song-frame.js'
import {frameMotion} from '../web/frame-motion.js'
import {castSong,advanceNotes} from '../web/cai-yan.js'

const tracks=JSON.parse(readFileSync(new URL('../web/assets/song-tracks.json',import.meta.url)))
const cai=heroes.find(h=>h.id===184)
function match(){
  const g=new Match(cai)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  for(const [i,x,y] of [[0,40,50],[5,47,50],[6,47,54],[7,50,53]])
    Object.assign(g.heroes[i],{x,y,hp:10000,max:10000,ranks:[1,1,1]})
  return g
}
function strip(g){
  const n=g.notes[0],path=n?n.trail.slice():g.noteTails[0]?.trail
  if(n&&!n.drawing)sampleNote(path,g.time,n)
  if(!path||path.length<2||g.time-path.at(-1).t>=noteTrailLife)return []
  const array=new Float32Array(6*17)
  trailPositions(path,g.time,noteTrailLife,tracks.trail.width[0][1],array,{x:0,y:-.8,z:.6})
  return Array.from(array)
}

test('Earworm releases from both hands on frame 6 then converges on the collision path',()=>{
  assert.deepEqual(sampleNoteOrigin(),noteOrigin)
  assert.equal(noteRelease,.2)
  const g=match(),p=g.player,view=frameMotion(g,new Set())
  assert.ok(requestSkill(g,1,{x:1,y:0}))
  assert.ok(requestSkill(g,0))
  g.tick(noteRelease-.01)
  view.project(()=>true)
  assert.equal(view.flight.notes.length,0)
  assert.equal(g.notes[0].trail.length,0)
  assert.ok(!p.song)
  p.x=41
  p.face={x:0,y:-1}
  g.tick(.01)
  const n=g.notes[0],point=notePoint(n)
  assert.ok(p.song&&g.input.bufferedSkill===null)
  assert.deepEqual(n.origin,{x:41,y:50})
  assert.ok(Math.abs(point.height-2.25508)<1e-6)
  assert.ok(Math.abs(point.x-42.33529)<1e-6&&Math.abs(point.y-49.99273)<1e-6)
  p.stun=2
  for(let i=0;i<8;i++)g.tick(.03)
  assert.deepEqual(notePoint(n),{x:n.x,y:n.y,height:1.4})
  g.tick(.04)
  assert.equal(n.contacts,1)
  assert.ok(n.trail.some(p=>p.x===47&&p.z===50&&p.y===1.4&&Math.abs(p.t-noteRelease-5/18)<1e-6))
})

test('interrupting the throw leaves no live or recorded projectile, trail or hit',()=>{
  for(const key of ['stun','silence','moonUntil','hp','life']){
    const g=match(),p=g.player
    beginRecording(g)
    assert.ok(g.cast(p,1,{x:1,y:0}))
    g.tick(.1)
    captureFrame(g)
    if(key==='life')p.life++
    else p[key]=key==='hp'?0:1
    g.tick(.15)
    captureFrame(g)
    assert.ok(!g.notes.length&&!g.noteTails.length&&!g.fx.some(f=>f.kind==='earworm'))
    assert.ok(!finishRecording(g).field.spells.some(s=>s.key==='notes'))
  }
})

test('the first frame after a seek recovers all six legs and the 400 ms fading tail',()=>{
  assert.equal(tracks.trail.life,noteTrailLife)
  const g=match(),frames=[]
  g.heroes[5].x=47.1
  beginRecording(g)
  assert.ok(g.cast(g.player,1,{x:1,y:0}))
  for(let i=0;i<135;i++){
    g.tick(1/30)
    captureFrame(g)
    frames.push([g.time,strip(g)])
  }
  const data=structuredClone(finishRecording(g).field)
  const segments=data.spells.filter(p=>p.key==='notes')
  assert.equal(segments.length,6)
  assert.ok(segments.slice(1).every(s=>s.corner?.t<s.at))
  assert.deepEqual(segments[0].props.origin,{x:40,y:50})
  assert.equal(segments.at(-1).tip.y,50)
  const {game,seek}=fieldPlayback(g,data)
  assert.ok(frames[47][1].length)
  assert.deepEqual(frames.at(-1)[1],[])
  for(const [t,expected] of frames.reverse()){
    seek(t,0)
    const actual=strip(game)
    assert.equal(actual.length,expected.length,'at '+t)
    for(const [i,v] of actual.entries())
      assert.ok(Math.abs(v-expected[i])<.0001,`time ${t} vertex ${i}: ${v} vs ${expected[i]}`)
  }
  seek(.618,0)
  const mid=strip(game)
  assert.ok(mid.length)
  seek(segments.at(-1).until+.1,6)
  assert.ok(!game.notes.length&&strip(game).length)
  seek(.618,0)
  assert.deepEqual(strip(game),mid)
})

test('point-blank contact records a single tail even when the head never reaches a capture',()=>{
  const g=match()
  g.heroes[5].x=41
  for(const u of g.heroes.slice(6))u.x=79
  beginRecording(g)
  g.cast(g.player,1,{x:1,y:0})
  for(let i=0;i<10;i++){g.tick(1/30);captureFrame(g)}
  assert.equal(g.notes.length,0)
  const expected=strip(g)
  assert.ok(expected.length&&expected.every(Number.isFinite))
  const data=finishRecording(g).field
  assert.equal(data.spells.filter(s=>s.key==='notes').length,1)
  const {game,seek}=fieldPlayback(g,data)
  seek(g.time,0)
  assert.equal(game.notes.length,0)
  assert.deepEqual(strip(game),expected)
  seek(0,0)
  assert.deepEqual(strip(game),[])
})

test('previous recordings without endpoints can reconstruct an active chain',()=>{
  const g=match()
  beginRecording(g)
  g.cast(g.player,1,{x:1,y:0})
  for(let i=0;i<135;i++){g.tick(1/30);captureFrame(g)}
  const data=finishRecording(g).field
  for(const p of data.spells){delete p.props.origin;delete p.tip}
  const {game,seek}=fieldPlayback(g,data)
  seek(.62,0)
  assert.ok(game.notes[0].trail.length>=12)
  assert.ok(strip(game).every(Number.isFinite))
  seek(4.4,0)
  assert.deepEqual(strip(game),[])
})

test('live vision gaps clear the history and a projected enemy note cannot leave sight',()=>{
  const g=match(),u=g.heroes[5]
  u.hero=cai
  g.units=[g.player,u]
  g.player.x=27.25
  const tick=()=>{
    g.time+=1/30
    advanceNotes(g,1/30)
  }
  const view=frameMotion(g,new Set())
  u.x=39
  castSong(g,u,1,{start:{x:39,y:50},v:{x:1,y:0}})
  for(let i=0;i<6;i++)tick()
  view.capture()
  tick()
  const n=g.notes[0]
  assert.equal(n.trail.length,2)
  view.prepare(1/60)
  view.project(()=>true)
  assert.deepEqual(view.flight.notes,[])
  tick()
  assert.deepEqual(n.trail,[])
  g.player.x=33
  tick()
  assert.equal(n.trail.length,1)
  tick()
  assert.equal(n.trail.length,2)
  assert.ok(n.trail.every(p=>p.t>=.1))
})
