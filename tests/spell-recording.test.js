import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {frameMotion} from '../web/frame-motion.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {bombFlight,rocketPoint} from '../web/luban.js'
import {oakPoint} from '../web/oak-bolt.js'
import {phoenixPoint} from '../web/hou-yi.js'
import {dajiPoint} from '../web/daji.js'
import {bombAdvice} from '../web/bomb-safety.js'
import {timePoint} from '../web/sun-bin.js'
import {slingPoint} from '../web/gao.js'
import {judgmentPoint} from '../web/devara.js'
import {meteorTally,meteorWarning} from '../web/meteor-contacts.js'

function duel(id){
  const g=new Match(heroes.find(h=>h.id===id))
  g.bot=()=>{}
  g.defend=()=>{}
  g.wave=Infinity
  Object.assign(g.player,{x:20,y:50,ranks:[1,1,1]})
  Object.assign(g.heroes[5],{x:27,y:50,hp:10000,max:10000})
  Object.assign(g.heroes[6],{x:29,y:50,hp:10000,max:10000})
  // Match omniscient playback while comparing projectile motion.
  g.scout(g.player,g.player,30,3)
  beginRecording(g)
  return g
}

test('Time Bomb follows its carrier and keeps the recorded blast radius after a seek',()=>{
  const g=duel(118)
  g.cast(g.player,0,{x:1,y:0})
  for(let i=0;i<120;i++){
    g.tick(1/30)
    if(i===40)g.heroes[5].y+=2
    captureFrame(g)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,r,y] of [[4,undefined,52],[2,3,52],[1,3,50],[0,undefined,50],[2,3,52]]){
    seek(t,0)
    const carrier=game.heroes[5]
    assert.equal(carrier.bomb?.radius,r)
    assert.equal(carrier.y,y)
    if(r){
      assert.equal(carrier.bomb.team,0)
      assert.equal(bombAdvice(game,carrier),undefined)
      seek(t,5)
      assert.equal(bombAdvice(game,carrier),'Spread out')
      seek(t,6)
      assert.equal(bombAdvice(game,carrier),'Move out')
    }
  }
})

const casts=[
  [169,2,'sunArrows'],[112,1,'rockets'],[112,0,'bombs'],[112,2,'airships'],
  [142,0,'fireballs'],[142,1,'cinders'],[174,0,'oakBolts'],[153,1,'daggers'],
  [109,0,'dajiShots'],[109,1,'dajiShots'],[109,2,'dajiShots'],[537,1,'judgments'],
  [118,0,'timeShots'],[118,2,'timeShots'],[118,2,'timeFields'],[110,2,'feathers'],[184,1,'notes'],[106,0,'fan']
]
function displayed(g,key){
  const view=frameMotion(g,new Set())
  view.project(()=>true)
  const rows=key==='fan'?[...view.flight.fans.values()]:view.flight[key]||g[key]
  return rows.filter(p=>!(p.release>g.time)).map(s=>{
    const p=key==='bombs'?bombFlight(s,g.time):key==='oakBolts'?oakPoint(s):
      key==='sunArrows'?phoenixPoint(s):key==='rockets'?rocketPoint(s):
      key==='dajiShots'?dajiPoint(s,g.time,1.35):key==='timeShots'?timePoint(s):
      key==='daggers'?slingPoint(s,1.8):key==='judgments'?judgmentPoint(s,1.79):s.flight||s
    const values=[p.x,p.y,p.height,p.z,p.dx,p.dy,p.age,p.detonate,p.lane,s.radius,
      s.v?.x,s.v?.y,s.target?s.remaining:null,g.heroes.indexOf(s.target),g.heroes.indexOf((s.shot||s).u)]
    return values.map(n=>n??null)
  })
}

for(const [id,slot,key] of casts)test(`reverse playback matches live ${key} for ${id} skill ${slot+1}`,()=>{
  const g=duel(id),samples=[]
  assert.ok(g.cast(g.player,slot,{x:1,y:0,distance:7}))
  for(let i=0;i<66;i++){
    g.tick(1/30)
    captureFrame(g)
    samples.push([g.time,displayed(g,key)])
  }
  const track=structuredClone(finishRecording(g).field)
  assert.ok(track.spells.some(p=>p.key===key))
  assert.ok(samples.some(([,rows])=>rows.length))
  const {game,seek}=fieldPlayback(g,track)
  for(const [t,want] of samples.reverse()){
    seek(t,0)
    const actual=displayed(game,key)
    assert.equal(actual.length,want.length,'count at '+t)
    want.forEach((row,i)=>row.forEach((n,j)=>{
      const value=actual[i][j]
      if(value===null||n===null)assert.equal(value,n)
      else assert.ok(Math.abs(value-n)<.0001,`${t} shot ${i} value ${j} expected ${n}, got ${value}`)
    }))
  }
  seek(0,0)
  assert.deepEqual(displayed(game,key),[])
})

test('vortex starts on the hit tick and reverts to the preview on rewind',()=>{
  const g=duel(106)
  g.cast(g.player,1,{x:1,y:0,distance:7})
  for(let i=0;i<36;i++){
    g.tick(1/30)
    captureFrame(g)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  function wind(t){
    seek(t,0)
    return game.fx.filter(f=>f.kind==='whirlwind')
  }
  assert.equal(wind(1)[0].active,true)
  assert.equal(wind(1)[0].team,g.player.team)
  assert.equal(wind(1).length,1)
  assert.ok(!wind(.15)[0].active)
  assert.equal(wind(.15)[0].team,g.player.team)
  assert.equal(wind(0).length,0)
})

test('meteor targets and attached bombs reference only playback actors',()=>{
  for(const [id,slot] of [[106,2],[118,0]]){
    const g=duel(id)
    g.cast(g.player,slot,{x:1,y:0,distance:7})
    for(let i=0;i<24;i++){
      g.tick(1/30)
      captureFrame(g)
    }
    const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
    seek(.6,5)
    if(id===106){
      const target=game.fx.find(e=>e.kind==='meteor').target
      assert.ok(game.heroes.includes(target))
      assert.ok(!g.heroes.includes(target))
    }else{
      assert.equal(game.heroes[5].bomb.until,g.heroes[5].bomb.until)
      assert.equal(game.heroes[5].bomb.explode,undefined)
    }
    seek(0,0)
    assert.ok(!game.fx.length&&!game.heroes[5].bomb)
  }
})

test('Meteor Storm restores each hero’s landed and pending hits in both seek directions',()=>{
  const g=duel(106)
  g.heroes[6].x=25
  g.scout(g.player,g.player,30,7)
  const view=(game,owner)=>game.heroes.slice(5,7).map(h=>{
    const tally=meteorTally(game,owner,h)
    if(tally?.pending){
      assert.equal(tally.pending.owner,owner)
      assert.equal(tally.pending.target,h)
    }
    return [tally?.count,tally?.pending?.ordinal]
  })
  assert.ok(g.cast(g.player,2))
  const samples=[]
  for(let i=0;i<190;i++){
    g.tick(1/30)
    captureFrame(g)
    samples.push([g.time,view(g,g.player)])
  }
  assert.deepEqual(samples[130][1],[[4,undefined],[4,undefined]])
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [time,expected] of [...samples,...samples.reverse()]){
    seek(time,0)
    assert.deepEqual(view(game,game.input.spectator),expected,'seek '+time)
    assert.ok(!meteorWarning(game,game.heroes[5]))
  }
})

test('a long shot interpolates between ticks and pre-spell recordings remain playable',()=>{
  const g=duel(169)
  g.time=2500
  const shot={u:g.player,x:11,y:35,dx:1,dy:0,travel:0,drawing:true}
  g.sunArrows.push(shot)
  captureFrame(g)
  shot.drawing=false
  g.time+=.03
  captureFrame(g)
  shot.x+=2
  shot.travel+=2
  g.time+=.03
  captureFrame(g)
  const track=structuredClone(finishRecording(g).field)
  const {game,seek}=fieldPlayback(g,track)
  seek(2500.045,0)
  assert.ok(Math.abs(game.sunArrows[0].x-12)<1e-5)
  assert.ok(Math.abs(game.sunArrows[0].travel-1)<1e-5)
  seek(2500.02,0)
  assert.equal(game.sunArrows.length,0)
  delete track.spells
  const old=fieldPlayback(g,track)
  old.seek(2500.045,0)
  assert.equal(old.game.sunArrows.length,0)
  assert.ok(old.game.player.hp)
})
