import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {riverPhase,riverTick} from '../web/river.js'
import {organizeRiver} from '../web/river-team.js'
import {objectiveTrip,rallySite,walkSite,sameSite} from '../web/objective-walk.js'
import {travelSeconds} from '../web/map-route.js'
import {sendSignal} from '../web/signals.js'
import {openingWalk} from '../web/route-stop.js'

function setup(time=230){
  const g=new Match(heroes[0])
  g.time=time
  const [b]=g.bosses
  if(time>=240)b.hp=b.max
  return {g,u:g.player,b}
}

test('walking starts 30 seconds before a public spawn, independently of Assemble',()=>{
  const {g,u,b}=setup(209.9)
  assert.equal(walkSite(g,b),undefined)
  g.time=210
  const site=walkSite(g,b),trip=objectiveTrip(g,site)
  assert.equal(site.spawnAt,240)
  assert.equal(trip.timing,30-trip.seconds+'s early')
  assert.equal(trip.seconds,Math.ceil(travelSeconds(g,trip.plan,false)))
  assert.equal(sendSignal(g,'objective',b),false)
  assert.equal(rallySite(g),undefined)
  g.time=232
  const updated=objectiveTrip(g,walkSite(g,b),trip)
  assert.equal(updated.plan,trip.plan)
  assert.equal(updated.timing,updated.seconds-8+'s after spawn')
  u.walkFrom=g.time+3
  assert.equal(objectiveTrip(g,site,trip).seconds,updated.seconds+3)
  assert.ok(!g.call&&!g.input.order)
})

test('public routes use a fixed pit in fog and only switch to a seen actor while visible',()=>{
  const {g,b}=setup(250)
  const original=walkSite(g,b),trip=objectiveTrip(g,original)
  assert.equal(original.waiting,true)
  Object.assign(b,{x:b.x+3,y:b.y+1,returning:true,hp:1,aggro:g.heroes[5]})
  assert.deepEqual(objectiveTrip(g,walkSite(g,b)).plan,trip.plan)
  assert.equal(walkSite(g,g.falcon),undefined)
  g.falcon.hp=g.falcon.max
  assert.equal(walkSite(g,g.falcon),undefined)
  g.scout(g.player,b,2,1)
  assert.equal(walkSite(g,b),undefined)
  b.returning=false
  const seen=walkSite(g,b)
  assert.ok(!seen.waiting&&!sameSite(original,seen))
  assert.equal(seen.x,b.x)
  assert.equal(objectiveTrip(g,seen).radius,g.player.hero.range)
  g.time=569
  assert.equal(objectiveTrip(g,walkSite(g,b)),undefined,'cannot reach the boss before its departure')
})

test('the phase change uses the advertised next life and never exposes a future random pit',()=>{
  const {g,b}=setup(590)
  b.hp=0;b.deadUntil=670
  assert.ok(sendSignal(g,'objective',b))
  const shadow=rallySite(g)
  assert.equal(shadow.name,'Shadow Overlord')
  assert.equal(shadow.life,b.life+1)
  assert.equal(shadow.spawnAt,600)
  g.time=600
  riverTick(g,b,1/30)
  assert.equal(sameSite(shadow,rallySite(g)),false)
  g.time=1197
  riverPhase(g)
  assert.ok(g.storm.spawn)
  assert.equal(walkSite(g,g.storm),undefined)
  g.time=1200
  riverPhase(g)
  assert.ok(g.bosses.includes(g.storm))
  assert.equal(walkSite(g,g.storm),undefined)
  riverTick(g,g.storm,1/30)
  const storm=walkSite(g,g.storm)
  assert.equal(storm.name,'Tempest Dragon')
  assert.ok(objectiveTrip(g,storm))
})

function offer(g,before=()=>true){
  const orders={available:()=>false}
  const nodes={strong:{},time:{},svg:{style:{}}}
  const button={hidden:true,querySelector:key=>nodes[key],setAttribute(name,value){this[name]=value}}
  let press,lift
  const bind=(el,use,read)=>{press=read;lift=use}
  const update=openingWalk(button,g,orders,bind,before,()=>true)
  update()
  return {orders,update,button,press,lift}
}

test('a scheduled call cannot steal a later gesture, hero life, route or changed spawn',()=>{
  for(const change of ['expire','swap','spawn','death','relocate','lock','stick','queue','recall','skill','blocked','valid']){
    const {g,u,b}=setup()
    assert.ok(sendSignal(g,'objective',b))
    let prior
    const {orders,update,button,press,lift}=offer(g,()=>{
      if(change==='expire')g.time=g.call.until
      if(change==='swap')g.call={...g.call}
      if(change==='spawn'){g.time=240;riverTick(g,b,1/30)}
      if(change==='death')u.life++
      if(change==='relocate')u.x+=2
      if(change==='lock')g.input.lock=b
      if(change==='stick')g.input.move.x=1
      if(change==='queue'){g.order({x:50,y:50});prior=g.input.order}
      if(change==='recall')u.recall=g.time+2
      if(change==='skill')g.input.bufferedSkill={i:1}
      return change==='blocked'?'Release movement controls first':true
    })
    const plan=press()
    assert.ok(plan&&plan===orders.rallyPlan&&!orders.campPlan)
    assert.match(button['aria-label'],/^Walk to Overlord, about/)
    lift({},plan)
    if(change!=='valid'){assert.equal(g.input.order,prior,change);continue}
    assert.ok(g.input.order.avoid&&!g.input.order.attackMove&&!g.input.order.target)
    assert.deepEqual(g.input.order.goal,plan.stops[0].goal)
    assert.ok(button.hidden&&!orders.rallyPlan)
    g.stopAttacks()
    update()
    assert.ok(button.hidden,'Stop dismisses this suggestion')
  }
})

test('only the public allied ping offers a shortcut and the walk survives its expiry',()=>{
  const {g,u,b}=setup(260)
  const j=g.heroes.find(h=>h!==u&&h.team===u.team&&h.hero.lane==='Jungle')
  Object.assign(j,{x:b.x+4,y:b.y,camp:b})
  organizeRiver(g)
  const {update,press}=offer(g)
  update(true)
  assert.match(update.rallyLabel(),/^Join Overlord · ~/)
  const plan=press()
  assert.ok(update.followRally({}))
  g.time+=4
  assert.ok(g.riverTeams[u.team])
  assert.equal(rallySite(g),undefined)
  assert.deepEqual(g.input.order.goal,plan.stops[0].goal)
  g.stopAttacks()
  assert.equal(rallySite(g),undefined)
  g.time=260
  g.defenseSignal={type:'gather',objective:g.defenses[0],until:265}
  assert.equal(rallySite(g),undefined)
})

test('a manual map location, a structure and the current attack target do not offer an objective walk',()=>{
  const {g,u}=setup(255)
  assert.ok(sendSignal(g,'attack',{x:50,y:50}))
  assert.equal(rallySite(g),undefined)
  assert.equal(walkSite(g,g.defenses[0]),undefined)
  g.time+=2
  assert.ok(sendSignal(g,'objective',g.bosses[0]))
  g.input.order={target:g.heroes[5]}
  assert.equal(rallySite(g),undefined)
  g.input.order=null
  Object.assign(u,g.bosses[0].spawn)
  assert.equal(objectiveTrip(g,rallySite(g)),undefined)
})
