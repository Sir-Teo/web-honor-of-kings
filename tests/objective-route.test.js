import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {clearLine,open} from '../web/nav.js'
import {planStops,routeDefenses,travelSeconds} from '../web/map-route.js'
import {enemyRanges} from '../web/tower-route.js'
import {objectivePlan,objectiveRadius} from '../web/objective-route.js'
import {objectiveTrip,walkSite} from '../web/objective-walk.js'
import {wouldReset} from '../web/jungle.js'

const match=id=>new Match(heroes.find(h=>h.id===id),{autoAttack:false})
const point=({x,y})=>Object.freeze({x,y})

function walk(g,plan){
  const u=g.player,start=g.time,eta=travelSeconds(g,plan,false)
  const [stop]=plan.stops,rings=enemyRanges(g)
  assert.equal(stop.attackMove,false)
  assert.equal(stop.avoid,true)
  assert.deepEqual(routeDefenses(g,plan),[])
  assert.deepEqual(stop.goal,stop.path[0])
  assert.ok(open(stop.goal.x,stop.goal.y))
  g.mapOrder(plan.stops,false)
  if(!u.hp){
    assert.ok(g.input.respawnRoute&&!g.input.order)
    g.time=u.deadUntil
    g.respawn(u)
  }
  assert.ok(g.input.order)
  for(let i=0;g.input.order&&i<1500;i++){
    g.time+=1/30
    g.followOrder(1/30)
    assert.ok(rings.every(d=>dist(d,u)>d.range))
  }
  assert.ok(!g.input.order&&dist(u,stop.goal)<1e-6)
  assert.ok(Math.abs(g.time-start-eta)<.04)
}

test('both attack and rally walks reach the advertised river, side and golem sites without scouting',()=>{
  const g=match(169),u=g.player
  g.concealed=()=>{throw Error('a public site does not require a fog query')}
  for(const site of [...g.bosses,g.sprite,g.falcon,...g.camps.filter(c=>c.kind==='golem')]){
    const p=point(site.spawn)
    for(const waiting of [true,false]){
      Object.assign(u,u.spawn)
      const plan=objectivePlan(g,p,{waiting})
      assert.deepEqual(plan.from,point(u.spawn))
      walk(g,plan)
      assert.ok(Math.abs(dist(u,p)-(waiting?2.5:g.attackReach()))<1e-6,site.buff)
    }
  }
})

test('the detour between opposite Azure camps stays clear of enemy fire on both teams',()=>{
  for(const team of [0,1]){
    const g=match(166)
    const azure=side=>point(g.camps.find(c=>c.buff==='azure'&&c.side===side).spawn)
    Object.assign(g.player,azure(team),{team})
    const p=azure(1-team)
    assert.ok(routeDefenses(g,planStops(g,[p],false,false)).length)
    const plan=objectivePlan(g,p)
    walk(g,plan)
    assert.ok(dist(g.player,p)<=g.attackReach())
  }
})

test('a reachable attack edge across a bank avoids a detour to the center',()=>{
  const g=match(123),p={x:58,y:80}
  Object.assign(g.player,{x:51,y:78})
  assert.ok(!clearLine(g.player,p))
  const plan=objectivePlan(g,p)
  assert.equal(plan.stops[0].path.length,1)
  walk(g,plan)
  assert.ok(Math.abs(dist(g.player,p)-g.attackReach())<1e-6)
  assert.equal(dist(objectivePlan(g,p).stops[0].goal,g.player),0)
})

test('a visible fresh Azure offers a safe pull even from inside attack range across the bank',()=>{
  const g=match(169),u=g.player,b=g.camps[0]
  g.time=80
  g.golem(b,0)
  Object.assign(u,{x:32.5,y:41})
  assert.ok(dist(u,b)<g.attackReach()&&wouldReset(b,u))
  const trip=objectiveTrip(g,walkSite(g,b))
  assert.ok(trip)
  walk(g,trip.plan)
  assert.ok(dist(u,b)<=g.attackReach()&&!wouldReset(b,u))
  assert.equal(objectiveTrip(g,walkSite(g,b)),undefined)
  g.bot=()=>{}
  g.wave=Infinity
  g.attack(u,b)
  for(let i=0;i<45;i++)g.tick(1/30)
  assert.ok(b.hp<b.max&&!b.returning&&b.aggro===u)
})

test('a safe golem edge keeps full reach and an engaged golem releases the closer stop',()=>{
  const g=match(169),u=g.player,b=g.camps[0]
  g.time=80
  g.golem(b,0)
  Object.assign(u,{x:20,y:52})
  const direct=objectiveTrip(g,walkSite(g,b))
  assert.equal(direct.plan.stops[0].path.length,1)
  walk(g,direct.plan)
  assert.ok(Math.abs(dist(u,b)-g.attackReach())<1e-6&&!wouldReset(b,u))
  Object.assign(u,{x:31,y:38})
  const fresh=objectiveTrip(g,walkSite(g,b))
  assert.ok(!wouldReset(b,fresh.plan.stops[0].goal))
  Object.assign(g.heroes[1],b.spawn)
  g.hurt(g.heroes[1],b,100)
  const engaged=objectiveTrip(g,walkSite(g,b),fresh)
  assert.notEqual(engaged.plan,fresh.plan)
  assert.ok(Math.abs(dist(engaged.plan.stops[0].goal,b)-g.attackReach())<1e-6)
  Object.assign(u,{x:32.5,y:41})
  assert.equal(objectiveTrip(g,walkSite(g,b),engaged),undefined)
})

test('a scouted enemy golem keeps its safe pull and tower detour',()=>{
  const g=match(169),u=g.player,b=g.camps[2]
  g.time=80
  g.golem(b,0)
  Object.assign(u,g.camps[0].spawn)
  g.scout(u,b,2,60)
  assert.ok(routeDefenses(g,planStops(g,[b.spawn],false,false)).length)
  const trip=objectiveTrip(g,walkSite(g,b))
  walk(g,trip.plan)
  assert.ok(dist(u,b)<=g.attackReach()&&!wouldReset(b,u))
})

test('a countdown still leads to the waiting circle and a hidden golem offers no walk',()=>{
  const g=match(169),u=g.player,b=g.camps[0]
  g.time=15
  Object.assign(u,{x:32.5,y:41})
  const rally=objectiveTrip(g,walkSite(g,b))
  assert.equal(rally.radius,2.5)
  assert.ok(Math.abs(dist(rally.plan.stops[0].goal,b.spawn)-2.5)<1e-6)
  Object.assign(u,u.spawn)
  g.time=30
  g.golem(b,0)
  assert.equal(objectiveTrip(g,walkSite(g,b),rally),undefined)
})

test('a site partially in range permits a safe flank, but a covered site keeps the prior order intact',()=>{
  const g=match(166),d=g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
  const p={x:d.x+d.range-1.5,y:d.y}
  g.order({x:50,y:50})
  const before=structuredClone([g.input.order,g.player.route])
  assert.equal(objectivePlan(g,point(d)),undefined)
  assert.equal(objectivePlan(g,{x:NaN,y:50}),undefined)
  const plan=objectivePlan(g,p)
  assert.deepEqual([g.input.order,g.player.route],before)
  walk(g,plan)
  assert.ok(dist(g.player,p)<=g.attackReach())
})

test('temporary reach and ready Smite do not leave a jungler outside normal attack range',()=>{
  const g=match(167),u=g.player
  assert.equal(u.common,'smite')
  u.empowered=g.time+1
  assert.ok(g.attackReach()>u.hero.range)
  assert.equal(objectiveRadius(g),u.hero.range)
  const p=point(g.bosses[0].spawn)
  walk(g,objectivePlan(g,p))
  assert.ok(dist(u,p)<=g.attackReach())
})

test('a defeated player starts at the next spawn and includes respawn time in the ETA',()=>{
  const g=match(166),u=g.player,p=point(g.falcon.spawn)
  g.time=240
  Object.assign(u,{x:40,y:56})
  g.hurt(g.heroes[5],u,1e6)
  const plan=objectivePlan(g,p,{waiting:true})
  assert.deepEqual(plan.from,point(u.spawn))
  assert.deepEqual(point(u),{x:40,y:56})
  assert.ok(travelSeconds(g,plan,false)>u.deadUntil-g.time)
  walk(g,plan)
  assert.ok(dist(u,p)<=2.5)
})
