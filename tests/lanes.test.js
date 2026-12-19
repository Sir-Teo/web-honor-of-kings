import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,teamFor} from '../web/heroes.js'
import {positions,assigned} from '../web/lanes.js'
import {spellFor} from '../web/loadouts.js'
import {Match} from '../web/game.js'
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

import {openingGuide} from '../web/lanes.js'
import {firstCamp} from '../web/jungle.js'
import {open} from '../web/nav.js'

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

import {followOpening,openingAvailable} from '../web/lanes.js'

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
