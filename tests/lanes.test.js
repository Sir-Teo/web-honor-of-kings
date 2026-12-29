import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,teamFor,replaceBot} from '../web/heroes.js'
import {positions,assigned,openingGuide,followOpening,openingAvailable,openingPlan} from '../web/lanes.js'
import {spellFor} from '../web/loadouts.js'
import {Match,dist} from '../web/game.js'
import {firstCamp} from '../web/jungle.js'
import {open,clearLine} from '../web/nav.js'
import {restoreSettings} from '../web/settings.js'
import {openingWalk} from '../web/route-stop.js'
import {snapshot,restoreReport} from '../web/history.js'
import {buildFor,indexOf,items} from '../web/equipment.js'

test('every hero can take each lane without duplicate heroes or missing positions',()=>{
  for(const hero of heroes)for(const [lane] of positions){
    const original=hero.lane
    const pick=assigned(hero,lane)
    const pool=[hero,...heroes.filter(h=>h.id!==hero.id)]
    const g=new Match(pick,{},null,pool)
    assert.equal(g.player.hero.lane,lane)
    assert.equal(g.heroes.length,10)
    assert.equal(new Set(g.heroes.map(u=>u.hero.id)).size,10)
    assert.deepEqual(g.heroes.slice(0,5).map(u=>u.hero),teamFor(pick,pool))
    for(const t of [0,1])assert.equal(new Set(g.heroes.filter(u=>u.team===t).map(u=>u.hero.lane)).size,5)
    assert.equal(hero.lane,original)
    assert.equal(g.player.common,spellFor(pick,{}))
    if(lane==='Jungle'){
      assert.equal(g.player.common,'smite')
      assert.ok(items[indexOf(buildFor(pick)[0])].jungle)
    }
    if(lane==='Roaming')assert.ok(items[indexOf(buildFor(pick)[0])].roam)
  }
})

test('saved common skill choices take priority and reports restore valid assignments only',()=>{
  const hero=heroes[0],pick=assigned(hero,'Jungle')
  assert.equal(spellFor(pick,{spells:{[hero.id]:'flash'}}),'flash')
  const g=new Match(pick)
  g.winner=1
  const record=JSON.parse(JSON.stringify(snapshot(g)))
  assert.equal(restoreReport(record).player.hero.lane,'Jungle')
  record.heroes[0].lane='<script>'
  assert.equal(restoreReport(record).player.hero,hero)
  delete record.heroes[0].lane
  assert.equal(restoreReport(record).player.hero,hero)
})

test('opening routes follow walkable ground to the assigned outer tower or Azure camp',()=>{
  for(const [lane,key] of positions){
    const g=new Match(assigned(heroes[0],lane)),u=g.player
    const guide=openingGuide(g)
    assert.equal(guide.key,key)
    const end=lane==='Jungle'?firstCamp(g,u):g.defenses.find(d=>d.team===0&&d.lane===u.lane&&d.tier===3)
    assert.deepEqual(guide.points.at(-1),{x:end.x,y:end.y})
    for(const [i,p] of guide.points.entries()){
      assert.ok(open(p.x,p.y),lane)
      if(i)assert.ok(Math.hypot(p.x-guide.points[i-1].x,p.y-guide.points[i-1].y)<1)
    }
    assert.equal(g.input.order,undefined)
  }
})

test('both junglers arrive before their first camp spawns and attack when it appears',()=>{
  const g=new Match(heroes[0])
  const junglers=g.heroes.filter(u=>u.hero.lane==='Jungle')
  assert.equal(junglers.length,2)
  for(let i=0;i<850;i++)g.tick(1/30)
  for(const u of junglers){
    const c=firstCamp(g,u)
    assert.equal(c.hp,0)
    assert.ok(Math.hypot(c.x-u.x,c.y-u.y)<=2)
  }
  for(let i=0;i<90;i++)g.tick(1/30)
  for(const u of junglers){
    const c=firstCamp(g,u)
    assert.ok(c.hp<c.max)
    assert.ok(u.camp===c)
  }
})

test('opening Walk lets every hero hit Azure with one tap on the 0:30 tick on either side',()=>{
  for(const hero of heroes)for(const team of [0,1]){
    const pick=team?heroes.find(h=>h.id!==hero.id):assigned(hero,'Jungle')
    const pool=team?replaceBot(pick,heroes,team,'Jungle',hero.id):heroes
    const g=new Match(pick,restoreSettings({autoAttack:false}),null,pool)
    g.wave=Infinity
    g.bot=g.defend=()=>{}
    if(team)g.player=g.heroes.find(h=>h.team===team&&h.hero.lane==='Jungle')
    const u=g.player,c=firstCamp(g,u),guide=openingGuide(g),label=hero.name+' side '+team
    assert.equal(u.hero.id,hero.id,label)
    assert.deepEqual(guide.points.at(-1),c.spawn,label)
    assert.ok(followOpening(g,guide),label)
    while(g.input.order&&g.time<29)g.tick(1/30)
    assert.ok(!g.input.order,label)
    assert.ok(dist(u,guide.points[guide.stops.at(-1)])<1e-7,label)
    const gap=dist(u,c.spawn)
    assert.ok(gap>2&&gap<g.attackReach(),label+' gap '+gap)
    assert.ok(open(u.x,u.y)&&clearLine(u,c.spawn),label)

    g.time=899/30
    Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true})
    g.tick(1/30)
    Object.assign(g.input,{attack:false,attackMode:null})
    assert.equal(u.attackAt,30,label)
    assert.ok(u.lastStrike?.target===c,label)
    assert.equal(dist(u,c.spawn),gap,label)
    for(let i=0;i<45;i++)g.tick(1/30)
    assert.equal(u.attackAt,30,label)
    assert.ok(c.hp<c.max&&c.aggro===u,label)
  }
})

test('the opening shortcut stages all five roles on their guide using ordinary editable map orders',()=>{
  for(const [lane] of positions){
    const g=new Match(assigned(heroes[0],lane)),u=g.player
    const guide=openingGuide(g)
    assert.ok(openingAvailable(g,guide))
    assert.ok(followOpening(g,guide,true))
    const order=g.input.order
    assert.equal(followOpening(g,guide),false)
    assert.equal(g.input.order,order)
    const route=[order,...order.queue]
    assert.ok(route.every(o=>o.attackMove))
    assert.deepEqual(route.map(o=>o.goal),guide.stops.map(i=>guide.points[i]))
    for(let i=0;i<20*30&&g.input.order;i++){
      g.followOrder(1/30)
      assert.ok(open(u.x,u.y))
    }
    assert.ok(!g.input.order)
    const end=guide.points.at(-1)
    assert.ok(Math.hypot(u.x-end.x,u.y-end.y)<6)
    assert.equal(followOpening(g,guide),false)
  }
})

test('follow rejoins ahead after walking, respects combat, expiry and practice and stops on manual movement',()=>{
  const g=new Match(assigned(heroes[0],'Mid Lane')),guide=openingGuide(g),u=g.player
  Object.assign(u,guide.points[guide.stops[1]])
  assert.ok(followOpening(g,guide))
  assert.deepEqual(g.input.order.goal,guide.points[guide.stops[2]])
  g.input.move={x:0,y:-1}
  g.playerActions(1/30)
  assert.equal(g.input.order,null)
  u.lastFight=1
  assert.equal(followOpening(g,guide),false)
  delete u.lastFight
  assert.equal(openingAvailable(g,guide),false)
  g.time=20
  assert.equal(followOpening(g,openingGuide(g)),false)
  const practice=new Match(heroes[0],{},null,heroes,null,undefined,null,heroes[1])
  assert.ok(practice.practice)
  assert.equal(followOpening(practice,openingGuide(practice)),false)
})

test('a sideways approach can rejoin the final opening stop for every assignment',()=>{
  for(const [lane] of positions){
    const g=new Match(assigned(heroes[0],lane)),guide=openingGuide(g)
    const u=g.player,end=guide.points.at(-1),last=guide.points[guide.stops.at(-1)]
    const clash=lane==='Clash Lane'
    Object.assign(u,{x:end.x+(clash?0:6.2),y:end.y-(clash?6.2:0)})
    assert.ok(open(u.x,u.y))
    const plan=openingPlan(g,guide)
    assert.deepEqual(plan.stops.map(s=>s.goal),[last],lane)
    assert.ok(!g.input.order)
    assert.ok(followOpening(g,guide))
    assert.deepEqual(g.input.order.goal,last)
    for(let i=0;g.input.order&&i<300;i++)g.followOrder(1/30)
    assert.ok(!g.input.order)
    assert.ok(Math.hypot(u.x-end.x,u.y-end.y)<6,lane)
    assert.equal(openingPlan(g,guide),undefined)
  }
})

test('the opening route cannot start a partial journey if a later stop is invalid',()=>{
  const g=new Match(assigned(heroes[0],'Mid Lane')),guide=openingGuide(g)
  guide.points[guide.stops[1]]={x:NaN,y:0}
  assert.equal(openingPlan(g,guide),undefined)
  assert.equal(followOpening(g,guide),false)
  assert.ok(!g.input.order&&!g.player.route)
})

test('opening Walk pauses for a visible opponent before first damage and returns if they leave',()=>{
  for(const [lane] of positions){
    const g=new Match(assigned(heroes[0],lane)),guide=openingGuide(g),end=guide.until
    const p=g.player,v=g.heroes[5]
    Object.assign(p,{x:46,y:50})
    Object.assign(v,{x:52,y:50,revealed:30})
    assert.equal(openingAvailable(g,guide),false,lane)
    assert.equal(followOpening(g,guide),false)
    assert.equal(guide.until,end)
    v.revealed=0
    v.hiddenUntil=30
    assert.ok(g.concealed(v,p.team))
    assert.ok(openingAvailable(g,guide))
    v.revealed=30
    v.x=p.x+12
    assert.ok(openingAvailable(g,guide))
    v.x=p.x+11.99
    assert.equal(openingAvailable(g,guide),false)
    v.hp=0
    assert.ok(openingAvailable(g,guide))
    assert.ok(!g.input.order)
  }
})

test('opening Walk rechecks eligibility at the physical release tick',()=>{
  for(const event of ['expired','enemy','combat','death','recall','moving','blocked','cast','new order','displaced','valid']){
    const g=new Match(assigned(heroes[0],'Jungle')),guide=openingGuide(g)
    const u=g.player,order={available:()=>openingAvailable(g,guide),openingPlan:()=>openingPlan(g,guide)}
    const title={},time={},button={hidden:true,setAttribute(){},querySelector:s=>s==='time'?time:title}
    let press,release,replacement
    const bind=(el,activate,read)=>{press=read;release=activate}
    const update=openingWalk(button,g,order,bind,()=>{
      if(event==='expired')g.time=guide.until
      if(event==='enemy')Object.assign(g.heroes[5],{x:u.x+5,y:u.y,revealed:30})
      if(event==='combat')u.lastFight=g.time
      if(event==='death')u.hp=0
      if(event==='recall')u.recall=g.time+5
      if(event==='moving')g.input.move.x=1
      if(event==='blocked')return 'Release movement controls first'
      if(event==='cast')g.input.bufferedSkill={i:1}
      if(event==='new order'){g.order({x:50,y:50});replacement=g.input.order}
      if(event==='displaced')u.x+=3
      return true
    },()=>true)
    update()
    assert.equal(button.hidden,false)
    assert.equal(title.textContent,'Azure Golem')
    assert.match(time.textContent,/^~\d+s$/)
    const original=press()
    assert.ok(original&&!g.input.order)
    release({},original)
    if(event==='valid'){
      assert.equal(button.hidden,true)
      assert.deepEqual(g.input.order.goal,original.stops[0].goal)
    }else assert.equal(g.input.order,replacement,event)
  }
})
