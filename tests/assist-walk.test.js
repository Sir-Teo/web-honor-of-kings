import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {sendSignal} from '../web/signals.js'
import {objectiveTrip,rallySite,objectiveReadout} from '../web/objective-walk.js'
import {objectiveFocus,startObjectiveWalk} from '../web/objective-progress.js'
import {openingWalk} from '../web/route-stop.js'
import {routeDefenses,planStops} from '../web/map-route.js'
import {tickRate} from '../web/match-clock.js'

const dt=1/tickRate
function setup(){
  const g=new Match(heroes[0],{autoAttack:false})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.time=90
  const [u,a]=g.heroes
  Object.assign(u,{x:45,y:50})
  Object.assign(a,{x:55,y:50})
  return {g,u,a}
}
function start(){
  const {g,u,a}=setup()
  assert.ok(sendSignal(g,'protect',a))
  const trip=objectiveTrip(g,rallySite(g))
  assert.ok(trip)
  startObjectiveWalk(g,trip)
  return {g,u,a,order:g.input.order}
}
function control(g,before=()=>true){
  const orders={available:()=>false}
  const nodes={strong:{},time:{},svg:{style:{}}}
  const button={hidden:true,querySelector:key=>nodes[key],setAttribute(name,value){this[name]=value}}
  let press,lift
  const update=openingWalk(button,g,orders,(_,use,read)=>{press=read;lift=use},before,()=>true)
  update()
  return {press,lift,button,orders,update}
}

test('only a reachable living teammate on a current Protect marker offers Help',()=>{
  const {g,u,a}=setup()
  const enemy=g.heroes[5]
  Object.assign(enemy,{x:49,y:50,revealed:160})
  for(const [type,target] of [['protect',u],['auto',enemy],['attack',a],['gather',a]]){
    assert.ok(sendSignal(g,type,target))
    assert.equal(rallySite(g),undefined)
    g.time+=2
  }
  assert.ok(sendSignal(g,'protect',a))
  assert.ok(!g.input.order)
  for(const point of [u,g.bases[1],g.defenses.find(d=>d.team===1&&d.kind==='tower')]){
    a.x=point.x;a.y=point.y
    assert.equal(objectiveTrip(g,rallySite(g)),undefined)
  }
  Object.assign(a,{x:55,y:50})
  assert.ok(objectiveTrip(g,rallySite(g)))
  g.time=g.call.until-.3
  assert.equal(objectiveTrip(g,rallySite(g)),undefined)
  g.time=g.call.until
  assert.equal(rallySite(g),undefined)
})

test('a Protect walk needs a movement tick strictly before expiry to finish',()=>{
  const {g,u,a}=setup()
  assert.ok(sendSignal(g,'protect',a))
  g.time=g.call.until-59*dt
  assert.equal(objectiveTrip(g,rallySite(g)),undefined)
  g.time-=dt
  const trip=objectiveTrip(g,rallySite(g))
  assert.ok(trip)
  startObjectiveWalk(g,trip)
  for(let i=0;i<59;i++)g.tick(dt)
  assert.ok(g.time<g.call.until&&!g.input.order&&dist(a,u)<=2.5)
  assert.equal(objectiveReadout(g).text,'Near '+a.hero.name)
})

test('a fractional start tick cannot extend the last step or leave a zero-second marker',()=>{
  const {g,u,a}=setup()
  g.time=1810/30
  assert.ok(sendSignal(g,'protect',a))
  startObjectiveWalk(g,objectiveTrip(g,rallySite(g)))
  g.time=2019/30
  const x=u.x
  g.tick(dt)
  assert.equal(u.x,x)
  assert.equal(g.time,g.call.until)
  assert.ok(!g.input.order)
  assert.equal(objectiveReadout(g).text,'Protect ended')
})

test('a held Help accepts the latest position only for the same signal, walk origin and ally life',()=>{
  for(const kind of ['valid','life','replace','order','moved','expire','takeover']){
    const {g,u,a}=setup()
    assert.ok(sendSignal(g,'auto',a))
    let prior
    const {press,lift,update,button,orders}=control(g,()=>{
      if(kind==='life')a.life++
      if(kind==='replace'){g.time+=1;assert.ok(sendSignal(g,'protect',a))}
      if(kind==='order'){g.order({x:48,y:50});prior=g.input.order}
      if(kind==='moved')u.x++
      if(kind==='expire')g.time=g.call.until
      if(kind==='takeover')g.input.move.x=1
      a.y=47
      return true
    })
    const first=press()
    assert.ok(first&&!button.hidden)
    const old=first.stops[0].goal
    for(let i=0;i<2;i++){
      a.y--
      g.time+=.3
      update()
    }
    assert.notDeepEqual(orders.rallyPlan.stops[0].goal,old)
    assert.match(update.rallyLabel(),/^Help /)
    assert.match(button['aria-label'],/^Walk to protect /)
    lift({},first)
    if(kind!=='valid'){assert.equal(g.input.order,prior,kind);continue}
    assert.ok(button.hidden&&g.input.order.avoid)
    assert.ok(dist(g.input.order.goal,a)<=2.5)
    assert.ok(!g.input.order.attackMove&&!g.input.order.target)
    g.stopAttacks()
    update()
    assert.ok(!press()&&button.hidden)
  }
})

test('moving to a teammate follows a turn, stops nearby and offers no attack or lock',()=>{
  const {g,u,a,order}=start()
  const old=order.goal
  assert.match(objectiveReadout(g).text,/Protect · 7s left/)
  for(let i=0;i<110&&g.input.order;i++){
    if(i>=5&&i<33)a.y-=.1
    g.tick(dt)
    if(g.input.order)assert.ok(g.input.order===order&&order.avoid)
  }
  assert.notDeepEqual(order.goal,old)
  assert.ok(!g.input.order&&!g.input.lock&&!g.input.bufferedAttack&&!objectiveFocus(g))
  assert.ok(dist(a,u)<=2.5)
  assert.equal(objectiveReadout(g).text,'Near '+a.hero.name)
})

test('a small shift just before arrival cannot send the player on to the next stop too soon',()=>{
  const {g,u,a,order}=start()
  const finish=order.goal
  Object.assign(u,{x:finish.x-.04,y:finish.y})
  a.x+=.3
  g.order({x:42,y:50},null,true,true)
  const next=order.queue[0],path=next.path
  g.tick(dt)
  assert.ok(g.input.order===order&&order.queue[0]===next&&!order.attackMove)
  assert.ok(order.goal!==finish&&next.path!==path)
  for(let i=0;i<10&&order.objectiveWalk;i++)g.tick(dt)
  assert.ok(order.attackMove&&!order.objectiveWalk&&!order.queue.length)
  assert.deepEqual(order.goal,next.goal)
})

test('a protective route reconnects queued stops after displacement or early termination under stun',()=>{
  for(const kind of ['dead','respawn','retired','expired','new call','arrived','danger']){
    const {g,u,a,order}=start()
    const plan=planStops(g,[{x:44,y:50},{x:42,y:51}],true,true,true)
    const [next,last]=plan.stops
    g.mapOrder(plan.stops,true)
    const path=next.path,tail=last.path
    a.y-=3
    g.tick(dt)
    assert.ok(order.queue[0]===next&&next.path!==path)
    assert.ok(order.queue[1]===last&&last.path===tail)
    assert.deepEqual(routeDefenses(g,{from:u,stops:[{goal:order.goal,path:u.route},next,last]}),[])
    u.stun=g.time+15
    if(kind==='dead'){a.hp=0;a.deadUntil=g.time+10}
    if(kind==='respawn')a.life++
    if(kind==='retired')a.retired=true
    if(kind==='expired')g.time=g.call.until-dt
    if(kind==='new call'){g.time++;assert.ok(sendSignal(g,'protect',g.heroes[3]))}
    if(kind==='arrived')Object.assign(a,{x:u.x+1,y:u.y})
    if(kind==='danger')Object.assign(a,{x:g.bases[1].x,y:g.bases[1].y})
    g.tick(dt)
    assert.ok(g.input.order===order&&order.avoid&&order.attackMove&&!order.objectiveWalk,kind)
    assert.deepEqual(order.goal,next.goal,kind)
    assert.ok(order.queue.length===1&&order.queue[0]===last&&last.path===tail)
    assert.match(objectiveReadout(g).text,/Next stop/)
  }
})
