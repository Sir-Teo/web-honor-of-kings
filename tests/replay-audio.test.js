import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {samples} from '../web/assets/audio/samples.js'
import {contact} from '../web/impact-audio.js'
import {heroVoice} from '../web/voices.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {replayAudio} from '../web/replay-audio.js'

const camera={x:50,y:50,halfWidth:10}
function record(){
  const heard=[]
  const pool=[heroes.find(h=>h.id===174),...heroes.filter(h=>h.id!==174)]
  const game=new Match(heroes.find(h=>h.id===538),{sound:true,voices:true},key=>heard.push(key),pool)
  const p=game.player,e=game.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:90,y:10})
  beginRecording(game)
  function finish(){
    const {sounds}=structuredClone(finishRecording(game).field)
    const played=[]
    const mixer=replayAudio(sounds,game.settings,(key,gain,signal,offset,sync,pan,rate)=>{
      played.push({key,gain,signal,offset,sync,pan,rate})
    })
    const play=(t,rate=1,hero=p,view=camera)=>mixer.update(t,rate,hero,view)
    return {sounds,played,mixer,play}
  }
  return {g:game,p,e,heard,finish}
}

test('each seek duration matches the WAV exported from its APK event',()=>{
  const source=JSON.parse(readFileSync('web/assets/audio/sources.json'))
  assert.deepEqual(samples,Object.fromEntries(Object.entries(source).map(([k,v])=>[k,v.samples])))
})

test('off-camera combat is captured independently of live sight and remixed for the watched hero',()=>{
  const {g,p,e,heard,finish}=record()
  g.time=1
  g.cue(e,'tower-attack')
  contact(g,e,'538-cut')
  g.cue(e,'166-attack')
  g.cue(e,'999-attack') // no clip in either library
  assert.deepEqual(heard,[])
  g.cue(p,'538-return')
  assert.deepEqual(heard,['538-return'])
  const {play,played,sounds}=finish()
  assert.equal(g.recordSound,undefined)
  assert.ok(!sounds.some(s=>s.key==='999-attack'))
  play(1.1)
  assert.deepEqual(played.map(s=>s.key),['538-return'])
  play(1.1,1,e,{x:90,y:10,halfWidth:11})
  assert.equal(played[0].signal.aborted,true)
  assert.deepEqual(played.slice(1).map(s=>s.key),['tower-attack','538-cut','166-attack'])
  assert.equal(played[1].pan,0)
  assert.equal(played[1].gain,.35)
  assert.equal(played[2].gain,.35*.62)
})

test('location, distance and per-impact filtering use the replay camera and match clock',()=>{
  const {g,p,e,finish}=record()
  const u=g.heroes[1]
  Object.assign(u,{x:43,y:50})
  g.time=10
  contact(g,e,'142-beam')
  contact(g,u,'142-beam')
  g.time=10.25
  contact(g,u,'142-beam')
  g.time=10.46
  u.x=57
  contact(g,u,'142-beam')
  const {play,played}=finish()
  for(const t of [10,10.1,10.26,10.46,10.46])play(t,1,p)
  assert.equal(played.length,2)
  assert.equal(played[0].pan,-.7)
  assert.equal(played[1].pan,.7)
  assert.equal(played[0].gain,.35*.62*(1-7/18))
})

test('pausing and changing speed cancel late audio and resume the same recorded take at its new offset',()=>{
  const {g,finish}=record()
  const u=g.heroes[1]
  Object.assign(u,{x:50,y:50})
  g.time=1
  g.cue(u,'105-attack')
  g.time=3
  g.cue(u,'105-attack')
  const {play,played,mixer}=finish()
  play(3.1)
  assert.equal(played[0].key,'105-attack-alt2')
  assert.ok(Math.abs(played[0].offset-.1)<1e-6)
  play(3.2,2)
  assert.equal(played[0].signal.aborted,true)
  assert.equal(played[1].rate,2)
  assert.equal(played[1].sync,true)
  play(3.21,4)
  assert.equal(played[1].signal.aborted,true)
  assert.equal(played.length,2)
  play(1.1,.5)
  assert.equal(played[2].key,'105-attack')
  assert.equal(played[2].rate,.5)
  mixer.stop()
  assert.equal(played[2].signal.aborted,true)
  play(3.1)
  assert.equal(played[3].key,played[0].key)
  play(8)
  assert.equal(played[3].signal.aborted,true)
  assert.equal(played.length,4)
})

test('recorded upgrades wait for the first line and cannot outlive an interruption',()=>{
  for(const event of ['upgrade','death','warning','q']){
    const {g,p,finish}=record()
    g.time=1
    heroVoice(g,p,'buy-1411')
    g.time=1.2
    heroVoice(g,p,'buy-1311')
    heroVoice(g,p,'buy-1423')
    g.time=2
    if(event==='warning')g.recordSound(null,'announcer-tower','team')
    else if(event!=='upgrade')heroVoice(g,p,event)
    captureFrame(g)
    g.time=5.25
    captureFrame(g)
    g.time=6
    captureFrame(g)
    const {sounds}=finish()
    const buys=sounds.filter(c=>c.key.startsWith('voice-538-buy-'))
    assert.equal(buys.length,event==='upgrade'?2:1,event)
    if(event==='upgrade'){
      assert.equal(buys[1].key,'voice-538-buy-1423')
      assert.ok(buys[0].until<=buys[1].at)
    }else assert.equal(buys[0].until,2)
  }
})

test('voice priorities, team announcements and canceled recalls survive a seek',()=>{
  const {g,p,e,finish}=record()
  const live=[]
  g.onVoice=event=>live.push(event)
  g.time=1
  heroVoice(g,p,'q')
  heroVoice(g,e,'r')
  g.time=1.1
  heroVoice(g,p,'first')
  assert.deepEqual(live,['q','first'])
  g.time=1.2
  g.recordSound(null,'announcer-move-out','team')
  g.time=1.3
  heroVoice(g,p,'kill5')
  g.time=5
  p.recall=12
  captureFrame(g)
  g.time=5.25
  p.recall=0
  captureFrame(g)
  const {play,played,sounds}=finish()
  assert.equal(sounds.find(c=>c.key==='voice-538-q').until,1.1)
  assert.equal(sounds.find(c=>c.key==='voice-538-first').until,1.2)
  assert.ok(!sounds.some(c=>c.key==='voice-538-kill5'))
  play(1.11)
  assert.equal(played[0].key,'voice-538-first')
  play(1.25)
  assert.equal(played[0].signal.aborted,true)
  assert.equal(played[1].key,'announcer-move-out')
  play(1.27,1,e)
  assert.equal(played[1].signal.aborted,true)
  assert.equal(played.at(-1).key,'voice-'+e.hero.id+'-r')
  g.settings.voices=false
  play(1.12)
  assert.equal(played.length,3)
  play(5.1)
  assert.equal(played[3].key,'recall')
  play(5.3)
  assert.equal(played[3].signal.aborted,true)
  g.settings.sound=false
  play(5.1)
  assert.equal(played.length,4)
})

test('match entry is centered for either viewpoint and a later revival stays personal',()=>{
  const {g,p,e,finish}=record()
  g.cue(p,'born')
  g.time=10
  g.cue(p,'revive')
  const {play,played}=finish()
  play(.25,1,e)
  play(.3,1,e)
  assert.deepEqual(played.map(s=>[s.key,s.gain,s.pan,s.offset]),[['born',.35,0,.25]])
  play(10.1,1,e)
  assert.equal(played.length,1)
  play(10.1,1,p)
  assert.equal(played.at(-1).key,'revive')
  play(.5,1,p)
  assert.equal(played.at(-1).key,'born')
  assert.equal(played.at(-1).offset,.5)
})

test('switching sides cancels unseen combat and rewinding uses sight at the source tick',()=>{
  const {g,p,e,finish}=record()
  Object.assign(e,{x:51,y:50,hiddenUntil:20})
  g.time=10
  g.cue(e,'166-attack')
  contact(g,e,'538-cut')
  g.time=10.1
  e.hiddenUntil=0
  e.revealed=15
  g.cue(e,'tower-attack')
  g.recordSound(null,'announcer-tower','team')
  g.recordSound(e,'recall','personal')
  const {mixer,played}=finish()
  const hear=(time,team,hero=p)=>{
    const first=played.length
    mixer.update(time,1,hero,camera,team)
    return played.slice(first).map(c=>c.key)
  }
  assert.deepEqual(hear(10,0),[])
  assert.deepEqual(hear(10,1),['166-attack','538-cut'])
  assert.deepEqual(hear(10.1,0),['tower-attack','announcer-tower'])
  assert.ok(played.slice(0,2).every(c=>c.signal.aborted))
  assert.deepEqual(hear(10.1,1),['166-attack','538-cut','tower-attack'])
  assert.ok(played[3].signal.aborted)
  assert.deepEqual(hear(10,0),[])
  assert.deepEqual(hear(10.1,0,e),['tower-attack'])
  assert.deepEqual(hear(10.1,1,e),['166-attack','538-cut','tower-attack','recall'])
})
