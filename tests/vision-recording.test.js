import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {hasVision,mapVision} from '../web/vision-recording.js'
import {defeatVisible,inSight,teamEffectVisible} from '../web/vision.js'

function match(){
  const g=new Match(heroes.find(h=>h.id===166))
  Object.assign(g.player,{x:46,y:46})
  Object.assign(g.heroes[5],{x:43,y:43})
  beginRecording(g)
  return g
}
function sample(g,t){
  g.time=t
  captureFrame(g)
}
function playback(g){
  const field=structuredClone(finishRecording(g).field)
  assert.ok(hasVision(field))
  return {field,map:mapVision(field,g.heroes),...fieldPlayback(g,field)}
}

test('a one-tick reveal between map samples survives rewinding without disclosing the next sighting',()=>{
  const g=match(),red=g.heroes[5]
  red.x=43.125
  red.revealed=.05
  sample(g,1/30)
  red.x=43.25
  sample(g,2/30)
  red.x=42.875
  red.revealed=1.2
  sample(g,1)
  red.x=43
  sample(g,2)
  const {game,map,seek}=playback(g)
  const enemy=game.heroes[5]
  for(const [t,x] of [[2,42.875],[.08,43.125],[0,null],[2/30,43.125],[1/30,43.125],[1,42.875],[.01,null]]){
    seek(t,5,0)
    const state=map(t,0).heroes[5]
    const hidden=t!==1&&t!==1/30
    assert.equal(state.missing,hidden)
    assert.equal(game.concealed(enemy),hidden)
    assert.equal(game.input.spectator,hidden?null:enemy)
    assert.equal(game.input.camera.x,x??game.bases[0].x)
    if(hidden){
      assert.equal(state.lastSeen?.x,x??undefined)
      assert.equal(enemy.replayLastSeen?.x,x??undefined)
    }
  }
  seek(.08,5,1)
  assert.equal(game.input.spectator,enemy)
  assert.equal(map(.08,1).heroes[5].missing,false)
  seek(.08,5)
  assert.equal(game.input.spectator,enemy)
  assert.equal(game.visionTeam,null)
})

test('moving scouts expose brush but not stealth and vanish on removal in both views',()=>{
  const g=match(),red=g.heroes[5]
  const scout={team:0,x:43,y:43,range:3,until:15,u:g.player}
  g.scouts.push(scout)
  sample(g,1)
  red.hiddenUntil=3
  sample(g,2)
  scout.x=75;scout.y=70
  sample(g,3)
  g.scouts.length=0
  sample(g,4)
  const {field,game,map,seek}=playback(g)
  assert.equal(field.vision.scouts.length,6)
  assert.ok(!('u' in field.vision.scouts[1][0]))
  for(const [t,visible,scouted] of [[1,true,false],[3,false,true],[2,false,false],[4,false,false],[3,false,true],[0,false,false]]){
    const state=map(t,0)
    seek(t,5,0)
    assert.equal(!state.heroes[5].missing,visible)
    assert.equal(!game.concealed(game.heroes[5]),visible)
    assert.equal(state.sight.sees(scout),scouted)
    assert.equal(inSight(game,scout,0),scouted)
    assert.equal(teamEffectVisible(game,1,scout),scouted)
    assert.ok(teamEffectVisible(game,0,scout))
  }
})

test('a troop supplies vision only while alive and an unseen death stays hidden on repeated seeks',()=>{
  const g=match(),blue=g.player
  const m=g.add(1,'minion',{x:50,y:50},500,10,6)
  Object.assign(m,{skin:'archer1',lane:1})
  sample(g,1)
  blue.hiddenUntil=4
  sample(g,2)
  g.time=3
  g.hurt(g.heroes[5],blue,1e6,false,true)
  captureFrame(g)
  m.hp=0
  sample(g,4)
  const {game,map,seek}=playback(g)
  for(const [t,team,seen] of [[3,1,false],[3,0,true],[3,null,true],[1,1,true],[2,1,false],[4,1,false]]){
    seek(t,0,team)
    if(team!=null)assert.equal(!map(t,team).heroes[0].missing,seen)
    assert.equal(!game.concealed(game.player),seen)
    if(t>=3)assert.equal(defeatVisible(game,game.player.defeat),seen)
  }
  assert.ok(map(1,1).markers.some(u=>u.kind==='troop'))
  assert.ok(!map(4,1).markers.some(u=>u.kind==='troop'))
})

test('older recordings without vision data retain the original full map and camera',()=>{
  const g=match()
  sample(g,2)
  const {field}=playback(g)
  delete field.vision
  for(const a of field.actors)delete a.changes.replaySight
  assert.ok(!hasVision(field))
  const {game,seek}=fieldPlayback(g,field)
  seek(1,5,0)
  assert.equal(game.visionTeam,null)
  assert.equal(game.input.spectator,game.heroes[5])
  assert.ok(inSight(game,game.bases[1],0))
})
