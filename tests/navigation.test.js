import test from 'node:test'
import assert from 'node:assert/strict'
import {open,travel,waypoint} from '../web/nav.js'
import {Match,lanes,unit,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'

test('jungle wall blocks normal movement while a bot can walk around it',()=>{
  const u={x:6,y:40},goal={x:16,y:40}
  travel(u,{x:1,y:0},10)
  assert.ok(u.x<10&&open(u.x,u.y))
  for(let i=0;i<250&&dist(u,goal)>.5;i++){
    const to=waypoint(u,goal)
    travel(u,unit(to.x-u.x,to.y-u.y),.16)
    assert.ok(open(u.x,u.y))
  }
  assert.ok(dist(u,goal)<.5)
})
test('tower pads, spawns and lanes are reachable',()=>{
  for(const p of lanes.flat())assert.ok(open(p.x,p.y))
  const m=new Match(heroes[0])
  m.spawnWave()
  assert.ok(m.units.every(u=>open(u.x,u.y)))
  assert.equal(m.units.filter(u=>u.kind==='tower').length,18)
})
