import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {planStops,routeTimes,travelSeconds,routeDefenses} from '../web/map-route.js'
import {routeMarkers} from '../web/route-markers.js'
import {openingGuide,openingStops,followOpening} from '../web/lanes.js'
import {campWalkPlan} from '../web/camp-route.js'

function arrival(g){
  const start=g.time
  for(let i=0;i<2000&&g.input.order;i++){
    g.time+=1/30
    g.followOrder(1/30)
  }
  assert.equal(g.input.order,null)
  return g.time-start
}

test('numbered stops keep their leg type, separate preview from commitment and renumber on arrival',()=>{
  const g=new Match(heroes[0])
  g.order({x:33,y:67})
  g.order({x:50,y:50},null,true,true)
  const {order}=g.input
  const plan=planStops(g,[{x:50,y:50}],true,false)
  const snapshot=structuredClone(order)
  const labels=append=>routeMarkers(order,plan,append).map(m=>[m.number,m.attack,m.preview])
  assert.deepEqual(labels(true),[[1,false,false],[2,true,false],[3,false,true]])
  assert.deepEqual(labels(false),[])
  assert.deepEqual(order,snapshot)
  const [next]=order.queue
  Object.assign(order,order.queue.shift())
  assert.equal(order.goal,next.goal)
  assert.deepEqual(labels(true),[[1,true,false],[2,false,true]])
})

test('coincident corner stops keep their numbers inside the canvas without covering each other',()=>{
  for(const x of [2,98])for(const y of [2,98]){
    const stop={goal:{x,y}}
    const order={...stop,queue:[stop,stop,stop]}
    const markers=routeMarkers(order,{stops:[stop]},true)
    assert.deepEqual(markers.map(m=>m.number),[1,2,3,4,5])
    for(const [i,{label}] of markers.entries()){
      assert.ok(label.x>=18&&label.y>=18&&label.x<=462&&label.y<=462)
      for(const other of markers.slice(0,i))
        assert.ok(Math.hypot(label.x-other.label.x,label.y-other.label.y)>=36)
    }
    order.queue=Array(40).fill(stop)
    const crowded=routeMarkers(order,{stops:[stop]},true)
    assert.equal(crowded[0].number,1)
    assert.equal(crowded.at(-1).number,42)
    assert.equal(crowded.at(-1).preview,true)
  }
})

test('all heroes leave the spring at the predicted speed and reach two stops on time',()=>{
  for(const hero of heroes){
    const g=new Match(hero)
    g.time=1
    const points=[{x:50,y:50},{x:88,y:15}]
    const plan=planStops(g,points,false,false)
    const seconds=travelSeconds(g,plan,false)
    assert.ok(!g.input.order&&!g.player.route)
    g.order(points[0])
    const first=travelSeconds(g,null,true)
    g.order(points[1],null,true)
    assert.ok(first<seconds)
    assert.deepEqual(routeTimes(g,null,true),{first,total:seconds})
    assert.equal(travelSeconds(g,null,true),seconds)
    const actual=arrival(g)
    assert.ok(Math.abs(actual-seconds)<.06,hero.name+' '+actual+' vs '+seconds)
    assert.ok(dist(g.player,points.at(-1))<1e-6)
  }
})

test('a camp walk after Smite waits for a planted attack or cast but lets Ying walk through her swing',()=>{
  for(const id of [167,152,538]){
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    const camp=buff=>g.camps.find(c=>c.side===u.team&&c.buff===buff)
    const azure=camp('azure')
    Object.assign(u,{x:azure.x-2,y:azure.y,common:'smite'})
    g.time=899/30
    g.tick(1/30)
    azure.hp=500
    if(id===152)assert.ok(g.cast(u,0,{x:1,y:0,distance:2}))
    else g.attack(u,azure)
    assert.ok(u.swingMotion||u.shotReady>g.time)
    assert.ok(g.useCommon(u))
    assert.equal(azure.hp,0)
    const plan=campWalkPlan(g,camp('lizard')),start=g.time
    const eta=travelSeconds(g,plan,false)
    g.orderStops(plan.stops,false)
    assert.equal(travelSeconds(g,null,true),eta)
    while(g.input.order&&g.time<start+5)g.tick(1/30)
    assert.ok(dist(u,plan.stops[0].goal)<1e-7)
    assert.ok(Math.abs(g.time-start-eta)<.04,u.hero.name)
    assert.equal(plan.seconds,Math.ceil(g.time-start))
  }
})

test('previewing a new stop includes the active detour, a queued bank and expiring Sprint',()=>{
  const g=new Match(heroes[0])
  Object.assign(g.player,{x:6,y:40,sprintUntil:3.25})
  g.order({x:16,y:40})
  g.order({x:11.5,y:22},null,true)
  const path=structuredClone(g.player.route),order=structuredClone(g.input.order)
  const point={x:11,y:30.5}
  const plan=planStops(g,[point],true,true)
  assert.deepEqual(plan.from,order.queue[0].goal)
  assert.equal(plan.stops[0].attackMove,true)
  const seconds=travelSeconds(g,plan,true)
  assert.deepEqual(g.player.route,path)
  assert.deepEqual(g.input.order,order)
  g.order(point,null,true,true)
  assert.deepEqual(g.input.order.queue.at(-1),plan.stops[0])
  assert.ok(Math.abs(arrival(g)-seconds)<.15)
})

test('invalid replacement or queued destination leaves the current route intact',()=>{
  const g=new Match(heroes[0])
  Object.assign(g.player,{x:50,y:50})
  g.order({x:16,y:40})
  g.order({x:6,y:40},null,true,true)
  const before=structuredClone(g.input.order),path=structuredClone(g.player.route)
  for(const append of [true,false])for(const point of [{x:0,y:0},{x:NaN,y:75}]){
    assert.equal(planStops(g,[point],append,false),undefined)
    g.order(point,null,append,false)
    assert.deepEqual(g.input.order,before)
    assert.deepEqual(g.player.route,path)
  }
})

test('opening badge previews every actual stop including jungle starts and roaming paths',()=>{
  for(const hero of heroes){
    const g=new Match(hero),guide=openingGuide(g)
    const plan=planStops(g,openingStops(g,guide),false,true)
    assert.ok(followOpening(g,guide,true))
    const {goal,attackMove,queue}=g.input.order
    assert.deepEqual(plan.stops,[{goal,path:g.player.route,attackMove},...queue])
  }
})

test('the path preview marks crossed enemy firing rings even when both endpoints are outside',()=>{
  const g=new Match(heroes[0])
  const tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  const from={x:tower.x-11,y:tower.y},goal={x:tower.x+11,y:tower.y}
  const leg={from,stops:[{path:[goal],goal}]}
  g.concealed=()=>{throw Error('route preview must not inspect fog')}
  assert.deepEqual(routeDefenses(g,leg),[tower])
  tower.hp=0
  assert.deepEqual(routeDefenses(g,leg),[])
})

const west={x:28,y:48},east={x:72,y:52}
test('both sides can detour between the two Azure camps without scouting under fog',()=>{
  for(const team of [0,1]){
    const g=new Match(heroes[0])
    Object.assign(g.player,west,{team})
    g.concealed=()=>{throw Error('ground orders cannot inspect fog')}
    const direct=planStops(g,[east],false,false)
    const [tower]=routeDefenses(g,direct)
    assert.equal(tower.team,1-team)
    const safe=planStops(g,[east],false,false,true)
    assert.deepEqual(routeDefenses(g,safe),[])
    assert.ok(travelSeconds(g,safe,false)>travelSeconds(g,direct,false))
    const time=travelSeconds(g,safe,false)
    g.orderStops(safe.stops,false)
    assert.equal(g.input.order.avoid,true)
    assert.ok(Math.abs(arrival(g)-time)<.034)
    assert.ok(dist(g.player,east)<1e-7)
    tower.hp=0
    Object.assign(g.player,west)
    const cleared=planStops(g,[east],false,false,true)
    assert.deepEqual(cleared.stops[0].path,direct.stops[0].path)
  }
})

test('a rejected stop anywhere in the plan preserves the active order and queue',()=>{
  const g=new Match(heroes[0])
  g.order(west)
  g.order(east,null,true,true)
  const before=structuredClone(g.input.order),path=structuredClone(g.player.route)
  for(const append of [true,false]){
    for(const d of g.defenses.filter(d=>d.team!==g.player.team)){
      assert.equal(planStops(g,[west,d,east],append,true,true),undefined)
    }
    assert.deepEqual(g.input.order,before)
    assert.deepEqual(g.player.route,path)
  }
  for(const d of g.defenses)d.hp=0
  const spring={x:98,y:2}
  assert.equal(routeDefenses(g,planStops(g,[spring],false,false))[0].kind,'fountain')
  assert.equal(planStops(g,[spring],false,false,true),undefined)
})

test('queued attack-move keeps its own detour and the following walk can enter tower range',()=>{
  const g=new Match(heroes[0])
  Object.assign(g.player,west)
  g.order(west)
  const plan=planStops(g,[east],true,true,true)
  g.orderStops(plan.stops,true)
  const tower=routeDefenses(g,planStops(g,[east],false,false))[0]
  g.order(tower,null,true)
  g.followOrder(1/30)
  assert.equal(g.input.order.avoid,true)
  assert.equal(g.input.order.attackMove,true)
  assert.equal(dist(g.player,west),0)
  let scans=0
  g.attackMoveScan=()=>{scans++;return {}}
  for(let i=0;i<1500&&g.input.order.avoid;i++){
    g.followOrder(1/30)
    assert.ok(dist(g.player,tower)>tower.range)
  }
  assert.ok(scans>1)
  assert.equal(g.input.order.avoid,undefined)
  assert.equal(g.input.order.attackMove,false)
  arrival(g)
  assert.ok(dist(g.player,tower)<1e-7)
})

test('after forced movement inside range, the next detour heads outward until clear',()=>{
  const g=new Match(heroes[0])
  Object.assign(g.player,west)
  const tower=routeDefenses(g,planStops(g,[east],false,false))[0]
  g.orderStops(planStops(g,[east],false,false,true).stops,false)
  Object.assign(g.player,{x:61,y:42,route:null})
  let previous=dist(g.player,tower)
  assert.ok(previous<tower.range)
  for(let i=0;i<1500&&g.input.order;i++){
    g.followOrder(1/30)
    const distance=dist(g.player,tower)
    if(previous<=tower.range)assert.ok(distance>=previous-1e-7)
    else assert.ok(distance>tower.range)
    previous=distance
  }
  assert.ok(dist(g.player,east)<1e-7)
})
