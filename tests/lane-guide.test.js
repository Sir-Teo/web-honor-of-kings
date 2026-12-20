import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {positions,assigned,openingGuide,openingActive,openingAvailable,followOpening} from '../web/lanes.js'
import {laneGuides} from '../web/assets/lane-guides.js'
import {guidePath,openingFrames} from '../web/lane-guide.js'

test('arrows turn at the next walkable leg and skip duplicate stops',()=>{
  const at=guidePath({points:[{x:1,y:6},{x:1,y:3},{x:1,y:3},{x:3,y:3}]})
  assert.deepEqual(at(2),{x:1,y:4,angle:0})
  assert.deepEqual(at(3),{x:1,y:3,angle:Math.PI/2})
  assert.deepEqual(at(4.25),{x:2.25,y:3,angle:Math.PI/2})
  assert.equal(at(6),undefined)
})

test('each four-second emitter uses its own mesh, rate, offset and travel speed',()=>{
  for(const [role,{arrow}] of Object.entries(laneGuides)){
    const clash=role==='clash'
    assert.equal(arrow.mesh.name,clash?'Signal_JianTou02':'fangpian_van_01')
    assert.deepEqual(openingFrames(arrow,0),[])
    const first=openingFrames(arrow,.25)
    assert.equal(first.length,1)
    assert.equal(first[0].distance,clash?5.72:2.86)
    const full=openingFrames(arrow,4.25)
    assert.equal(full.length,clash?4:8)
    assert.deepEqual(openingFrames(arrow,18.25),full)
    assert.deepEqual(openingFrames(arrow,0,true),openingFrames(arrow,19,true))
  }
})

test('a walking order replaces only the minimap shortcut and arriving or fighting ends both guides',()=>{
  for(const [lane] of positions){
    const game=new Match(assigned(heroes[0],lane)),guide=openingGuide(game)
    assert.ok(followOpening(game,guide))
    assert.ok(!openingAvailable(game,guide))
    assert.ok(openingActive(game,guide))
    game.time=guide.until
    assert.ok(!openingActive(game,guide))
    game.time=2
    if(lane==='Jungle')Object.assign(game.player,guide.points.at(-1))
    else game.player.lastFight=2
    assert.ok(!openingActive(game,guide))
    assert.equal(guide.until,0)
  }
})
