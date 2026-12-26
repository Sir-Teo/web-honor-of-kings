import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {walkSite,objectiveTrip,objectiveReadout} from '../web/objective-walk.js'
import {startObjectiveWalk} from '../web/objective-progress.js'
import {planStops,travelSeconds,routeDefenses} from '../web/map-route.js'
import {tickRate} from '../web/match-clock.js'
import {opening,shadowSpawn} from '../web/river-clock.js'

const dt=1/tickRate
function tickAt(g,t){
  g.time=t-dt
  g.tick(dt)
}

function setup(t=245,hero=heroes[0]){
  const g=new Match(hero,{autoAttack:false})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  tickAt(g,t)
  return g
}

function start(g,b=g.bosses[0]){
  const trip=objectiveTrip(g,walkSite(g,b))
  assert.ok(trip)
  startObjectiveWalk(g,trip)
  return trip
}

function append(g){
  const tail=planStops(g,[{x:15,y:84},g.player.spawn],true,true,true)
  g.mapOrder(tail.stops,true)
  return tail.stops
}

test('a route accepted during a beam includes the remaining channel in its ETA',()=>{
  const g=setup(210,heroes.find(h=>h.id===142)),u=g.player
  Object.assign(u,{x:40,y:40,ranks:[1,1,1],level:4})
  g.cast(u,2,{x:1,y:0})
  assert.ok(u.beam>g.time+3)
  const {seconds}=start(g),began=g.time
  const eta=travelSeconds(g,null,true)
  assert.equal(seconds,Math.ceil(eta))
  assert.equal(objectiveReadout(g).text,'Overlord · ~'+seconds+'s away · Spawns in 30s')
  for(let i=0;g.input.order&&i<400;i++)g.tick(dt)
  assert.ok(Math.abs(g.time-began-eta)<.1)
})

test('a public kill ends the walk during a stun with no player action or rendering',()=>{
  const g=setup()
  start(g)
  g.player.stun=g.time+20
  g.hurt(g.heroes[5],g.bosses[0],1e6)
  g.tick(dt)
  assert.equal(g.input.order,null)
  assert.equal(g.player.route,null)
  assert.equal(objectiveReadout(g).text,'Overlord taken · Walk stopped')
  tickAt(g,g.time+5)
  assert.equal(objectiveReadout(g),undefined)
})

test('only the current leg contributes to the objective ETA and a kill reconnects the remaining stops',()=>{
  const g=setup(),u=g.player
  const trip=start(g),order=g.input.order
  const [next,last]=append(g)
  assert.ok(travelSeconds(g,null,true)>trip.seconds)
  assert.equal(objectiveReadout(g).text,'Overlord · ~'+trip.seconds+'s away')
  u.stun=g.time+1
  g.hurt(g.heroes[5],g.bosses[0],1e6)
  g.tick(dt)
  assert.equal(g.input.order,order)
  assert.equal(order.objectiveWalk,undefined)
  assert.deepEqual(order.goal,next.goal)
  assert.ok(order.attackMove&&order.avoid)
  assert.deepEqual(order.queue,[last])
  assert.deepEqual(routeDefenses(g,{from:u,stops:[{goal:order.goal,path:u.route}]}),[])
  assert.equal(objectiveReadout(g).text,'Overlord taken · Next stop')
  for(let i=0;i<500&&g.input.order;i++)g.tick(dt)
  assert.ok(!g.input.order&&dist(u,last.goal)<1e-6)
})

test('an explicit stop in tower range keeps its original approach when no safe bypass exists',()=>{
  const g=setup()
  start(g)
  const order=g.input.order,goal=order.goal
  const tower=g.defenses.find(d=>d.hp&&d.team!==g.player.team)
  const next=planStops(g,[tower],true,true,false)
  g.mapOrder(next.stops,true)
  g.hurt(g.heroes[5],g.bosses[0],1e6)
  g.tick(dt)
  assert.equal(order.goal,goal)
  assert.equal(order.objectiveWalk,undefined)
  assert.deepEqual(order.queue,next.stops)
  assert.equal(objectiveReadout(g).text,'Overlord taken · Keeping route')
})

test('finishing an objective leg normally removes its marker before the next stop',()=>{
  const g=setup()
  start(g)
  const [next]=append(g)
  for(let i=0;g.input.order?.objectiveWalk&&i<900;i++)g.tick(dt)
  assert.deepEqual(g.input.order.goal,next.goal)
  g.hurt(g.heroes[5],g.bosses[0],1e6)
  g.tick(dt)
  assert.deepEqual(g.input.order.goal,next.goal)
  assert.equal(objectiveReadout(g),undefined)
})

test('the same accepted life survives respawn, and a kill before or after it stops the walk',()=>{
  for(const pending of [true,false]){
    const g=setup(),u=g.player
    g.hurt(g.heroes[5],u,1e6)
    const trip=start(g),site=g.input.respawnRoute.objectiveWalk
    assert.equal(objectiveReadout(g).text,'Overlord · ~'+trip.seconds+'s away')
    if(!pending){
      tickAt(g,u.deadUntil)
      assert.equal(g.input.order.objectiveWalk,site)
    }
    g.hurt(g.heroes[5],g.bosses[0],1e6)
    g.tick(dt)
    assert.ok(!g.input.respawnRoute&&!g.input.order)
    assert.equal(objectiveReadout(g).state,'ended')
    if(pending)tickAt(g,u.deadUntil)
    assert.ok(u.hp&&!g.input.order)
  }
})

test('a kill on the respawn boundary reroutes from base even when the defeat was across the map',()=>{
  const g=setup(),u=g.player
  Object.assign(u,{x:70,y:38})
  g.hurt(g.heroes[5],u,1e6)
  start(g)
  const [next,last]=append(g)
  const expected=planStops(g,[next.goal],false,true,true).stops[0]
  g.time=u.deadUntil-dt
  g.hurt(g.heroes[5],g.bosses[0],1e6)
  g.tick(dt)
  assert.ok(u.hp&&g.input.order.attackMove)
  assert.deepEqual(g.input.order.goal,next.goal)
  assert.deepEqual(g.input.order.queue,[last])
  assert.deepEqual(u.route,expected.path)
  assert.ok(!g.input.order.objectiveWalk)
  assert.equal(objectiveReadout(g).text,'Overlord taken · Next stop')
  g.tick(dt)
  assert.equal(objectiveReadout(g).state,'ended')
})

test('a pending change of destination remains visible across the respawn tick',()=>{
  const g=setup(),u=g.player
  g.hurt(g.heroes[5],u,1e6)
  start(g)
  append(g)
  g.time=u.deadUntil-2*dt
  g.hurt(g.heroes[5],g.bosses[0],1e6)
  g.tick(dt)
  const result=objectiveReadout(g)
  assert.equal(result.text,'Overlord taken · Next stop')
  assert.equal(u.hp,0)
  g.tick(dt)
  assert.ok(u.hp)
  assert.equal(objectiveReadout(g),result)
})

test('arriving early shows the remaining spawn time until steering or spawn',()=>{
  for(const steer of [true,false]){
    const g=setup(225)
    Object.assign(g.player,{x:50,y:50})
    const {site}=start(g)
    for(let i=0;i<400&&g.input.order;i++)g.tick(dt)
    assert.equal(objectiveReadout(g).state,'waiting')
    assert.match(objectiveReadout(g).text,/Overlord · Spawns in [1-9]s/)
    if(steer){
      g.input.move.x=1
      g.tick(dt)
    }else tickAt(g,site.spawnAt)
    assert.equal(objectiveReadout(g),undefined)
  }
})

test('a delay that will miss departure warns, then expires the right phase',()=>{
  const g=setup(550)
  Object.assign(g.player,{x:50,y:50})
  start(g)
  assert.equal(objectiveReadout(g).late,false)
  g.player.stun=opening.until+3
  const readout=objectiveReadout(g)
  assert.ok(readout.late)
  assert.match(readout.text,/Leaves in 20s/)
  tickAt(g,opening.until)
  assert.equal(objectiveReadout(g).text,'Overlord left · Walk stopped')
  const {site}=start(g)
  assert.equal(site.spawnAt,shadowSpawn)
  tickAt(g,shadowSpawn)
  assert.equal(g.input.order.objectiveWalk.life,g.bosses[0].life)
  assert.match(objectiveReadout(g).text,/^Shadow Overlord/)
  g.hurt(g.heroes[5],g.bosses[0],1e6)
  g.tick(dt)
  assert.equal(objectiveReadout(g).state,'ended')
})

test('the Sprite cannot be offered when the hero would arrive after retirement',()=>{
  const g=setup(599)
  g.scout(g.player,g.sprite,3,2)
  const site=walkSite(g,g.sprite)
  assert.ok(site)
  assert.equal(objectiveTrip(g,site),undefined)
})

test('a golem death in fog never changes an accepted walk or discloses the clear',()=>{
  for(const seen of [false,true]){
    const g=setup(22),b=g.camps[0]
    start(g,b)
    tickAt(g,30)
    assert.equal(objectiveReadout(g).state,'active')
    if(seen)g.scout(g.player,b,3,2)
    g.hurt(g.heroes[5],b,1e6)
    g.tick(dt)
    assert.equal(!!g.input.order,!seen)
    assert.equal(objectiveReadout(g).state,seen?'ended':'active')
  }
})

test('manual replacement and Stop leave no stale result after a public kill',()=>{
  for(const replace of [false,true]){
    const g=setup()
    start(g)
    if(replace)g.mapOrder(planStops(g,[{x:15,y:84}],false,false).stops,false)
    else g.stopAttacks()
    const order=g.input.order
    g.hurt(g.heroes[5],g.bosses[0],1e6)
    g.tick(dt)
    assert.equal(g.input.order,order)
    assert.equal(objectiveReadout(g),undefined)
  }
})
