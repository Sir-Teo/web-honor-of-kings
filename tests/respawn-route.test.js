import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {planStops,travelSeconds,routeTimes,routeDefenses} from '../web/map-route.js'
import {routeOrder,awaitingSpawn} from '../web/respawn.js'

const mid={x:50,y:50},west={x:28,y:48},east={x:72,y:52}
function defeated(practice=false){
  const g=practice?new Match(heroes[0],{},null,heroes,null,null,null,heroes[1]):new Match(heroes[0])
  g.bot=g.defend=()=>{}
  g.time=240
  g.wave=Infinity
  Object.assign(g.player,{x:40,y:56})
  g.hurt(g.heroes.at(-1),g.player,1e6)
  assert.ok(awaitingSpawn(g))
  return g
}
function place(g,goal,append=false,attack=false){
  const plan=planStops(g,[goal],append,attack,true)
  assert.ok(plan)
  assert.deepEqual(routeDefenses(g,plan),[])
  g.mapOrder(plan.stops,append)
  return plan
}

test('both arrival estimates include the wait and the queue inherits the first leg’s speed clock',()=>{
  const g=defeated()
  place(g,west)
  const first=travelSeconds(g,null,true)
  place(g,east,true,true)
  const total=travelSeconds(g,null,true)
  assert.ok(total>first&&first>g.player.deadUntil-g.time)
  assert.deepEqual(routeTimes(g,null,true),{first,total})
})

test('a respawn order leaves the player at the defeat point until spawn and includes home speed in its ETA',()=>{
  const g=defeated(),p=g.player,start=g.time
  const plan=place(g,mid)
  assert.equal(dist(plan.from,p.spawn),0)
  const time=travelSeconds(g,null,true)
  assert.equal(travelSeconds(g,plan,false),time)
  assert.ok(time>p.deadUntil-start)
  g.time=p.deadUntil-2/30
  g.tick(1/30)
  assert.equal(p.hp,0)
  assert.equal(dist(p,{x:40,y:56}),0)
  assert.ok(!g.input.order)
  g.tick(1/30)
  assert.ok(p.hp&&g.input.order.avoid)
  assert.ok(!g.input.respawnRoute)
  for(let i=0;i<900&&g.input.order;i++)g.tick(1/30)
  assert.ok(dist(p,mid)<1e-7)
  assert.ok(Math.abs(g.time-start-time)<.07)
})

test('mixed queued legs, undo and tower avoidance survive respawn without inheriting spectator clicks',()=>{
  const g=defeated(),p=g.player
  place(g,west)
  const next=place(g,east,true,true)
  assert.deepEqual(next.from,west)
  place(g,mid,true)
  routeOrder(g).queue.pop()
  const eta=travelSeconds(g,null,true)
  g.order(mid)
  g.respawn(g.heroes[2])
  assert.equal(routeOrder(g).queue.length,1)
  assert.equal(travelSeconds(g,null,true),eta)
  g.time=p.deadUntil
  g.respawn(p)
  assert.deepEqual(g.input.order.goal,west)
  assert.deepEqual(g.input.order.queue,next.stops)
  assert.ok(g.input.order.queue[0].attackMove&&g.input.order.queue[0].avoid)
  assert.ok(Math.abs(travelSeconds(g,null,true)+20.4-eta)<.08)
})

test('practice plans start at the training position and steering takes over on the first tick',()=>{
  const g=defeated(true),p=g.player
  const plan=place(g,west)
  assert.deepEqual(plan.from,{x:48,y:52})
  g.time=p.deadUntil-1/30
  g.input.move={x:1,y:0}
  g.tick(1/30)
  assert.ok(p.hp&&p.x>48)
  assert.ok(!g.input.order&&!g.input.respawnRoute)
})

test('Stop, a different life, a moved spawn or an ended match invalidates a plan',()=>{
  for(const change of [g=>g.stopAttacks(),g=>g.player.life++,g=>g.player.spawn.x++,g=>g.winner=1]){
    const g=defeated()
    place(g,mid)
    change(g)
    assert.ok(!routeOrder(g))
    g.respawn(g.player)
    assert.ok(!g.input.order&&!g.input.respawnRoute)
  }
})

test('a stop queued after a spawn change starts a fresh route from the new origin',()=>{
  for(const practice of [false,true]){
    const g=defeated(practice),p=g.player
    place(g,mid)
    if(practice)p.trainingSpot=[46,52]
    else p.spawn.x++
    assert.ok(!routeOrder(g))
    const next=place(g,west,true,true)
    assert.deepEqual(next.from,practice?{x:46,y:52}:p.spawn)
    assert.equal(routeOrder(g).queue.length,0)
    g.time=p.deadUntil-1/30
    g.tick(1/30)
    assert.ok(p.hp&&g.input.order?.attackMove)
    assert.deepEqual(g.input.order.goal,west)
  }
})

test('a temporary in-place revival cannot queue movement',()=>{
  const g=defeated()
  const plan=planStops(g,[mid],false,false)
  g.player.sanctuary=true
  assert.equal(awaitingSpawn(g),false)
  g.mapOrder(plan.stops,false)
  assert.ok(!routeOrder(g)&&!g.input.respawnRoute)
})

test('the planned return uses the Home Guard tier at revival even across a stage change',()=>{
  for(const [at,duration] of [[600,6.5],[900,8.5],[1200,11]]){
    const g=defeated(),p=g.player
    g.time=at-2
    p.deadUntil=at
    place(g,mid)
    const estimate=travelSeconds(g,null,true)
    g.time=at-1/30
    g.tick(1/30)
    assert.equal(p.baseGuardUntil,at+duration)
    for(let i=0;i<900&&g.input.order;i++)g.tick(1/30)
    assert.ok(dist(p,mid)<1e-7)
    assert.ok(Math.abs(g.time-at+2-estimate)<.08)
  }
})
