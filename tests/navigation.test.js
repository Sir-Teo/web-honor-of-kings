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

test('ground orders go around walls and stop on arrival or manual input',()=>{
  const g=new Match(heroes[0]),p=g.player
  g.bot=()=>{}
  Object.assign(p,{x:6,y:40})
  const goal={x:16,y:40}
  g.order(goal)
  for(let i=0;i<240&&g.input.order;i++)g.tick(1/30)
  assert.ok(dist(p,goal)<.4)
  assert.equal(g.input.order,null)
  g.order({x:6,y:40})
  g.input.move={x:0,y:1}
  g.tick(1/30)
  assert.equal(g.input.order,null)
})

test('attack orders follow visible targets, attack in range and end on lost vision',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.bot=()=>{}
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:56,y:50})
  g.order(e,e)
  for(let i=0;i<25;i++)g.tick(1/30)
  assert.ok(p.x>50&&e.hp<e.max)
  e.hiddenUntil=10
  g.tick(1/30)
  assert.equal(g.input.order,null)
  g.order(e,e)
  assert.equal(g.input.order,null)
})

test('a visible hovered opponent takes priority over a nearer opponent',()=>{
  const g=new Match(heroes[1]),p=g.player,e=g.heroes[5],other=g.heroes[6]
  g.bot=()=>{}
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:52,y:50})
  Object.assign(other,{x:55,y:50})
  g.input.attack=true
  g.input.hover=other
  g.tick(1/30)
  assert.equal(g.shots.find(s=>s.u===p)?.v,other)
})

test('queued stops route around jungle walls in order and can be replaced or cancelled',()=>{
  const g=new Match(heroes[0]),p=g.player
  Object.assign(p,{x:6,y:40})
  const stops=[{x:16,y:40},{x:50,y:50},{x:6,y:40}]
  for(const stop of stops)g.order(stop,null,true)
  assert.equal(g.input.order.queue.length,2)
  for(const stop of stops){
    const goal=g.input.order.goal
    assert.deepEqual(goal,stop)
    for(let i=0;i<1200&&g.input.order?.goal===goal;i++){
      g.followOrder(1/30)
      assert.ok(open(p.x,p.y))
    }
    assert.ok(dist(p,goal)<=.32)
  }
  assert.equal(g.input.order,null)
  for(const stop of stops)g.order(stop,null,true)
  g.order(stops[1])
  assert.equal(g.input.order.queue.length,0)
  g.order(stops[0],null,true)
  g.stopAttacks()
  assert.equal(g.input.order,null)
})

test('a map order cannot cut through the diagonal gap near Fire Beak',()=>{
  const g=new Match(heroes[0]),p=g.player,goal={x:47,y:95}
  Object.assign(p,{x:74,y:52})
  assert.ok(open(65.75,75.25)&&open(65.25,75.75))
  assert.ok(!open(65.25,75.25)&&!open(65.75,75.75))
  g.order(goal)
  for(let i=0;i<600&&g.input.order;i++)g.followOrder(1/30)
  assert.equal(g.input.order,null)
  assert.ok(dist(p,goal)<=.32)
})

test('fast walks reach a tight jungle turn without oscillating past the waypoint',()=>{
  const g=new Match(heroes[0]),p=g.player,goal={x:82.6,y:54.1}
  Object.assign(p,{x:26,y:48,sprintUntil:30,lastFight:-10})
  g.order(goal)
  for(let i=0;i<400&&g.input.order;i++){
    g.followOrder(1/30)
    assert.ok(open(p.x,p.y))
  }
  assert.equal(g.input.order,null)
  assert.ok(dist(p,goal)<=.32)
})
