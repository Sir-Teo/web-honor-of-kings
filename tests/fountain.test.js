import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {fountains} from '../web/assets/terrain/fountain.js'
import {insideFountain,guardSpeed,guardDuration} from '../web/fountain.js'
import {open,route} from '../web/nav.js'
import {incomingDefense} from '../web/structures.js'

function setup(){
  const g=new Match(heroes.find(h=>h.id===109))
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  return g
}
function advance(g,n){
  for(let i=0;i<n;i++)g.tick(1/60)
}

test('the ten distinct formation slots are walkable, behind the crystals and connected to mid',()=>{
  const g=setup()
  for(const team of [0,1]){
    const allies=g.heroes.filter(u=>u.team===team)
    assert.equal(new Set(allies.map(u=>u.x+','+u.y)).size,5)
    for(const u of allies){
      assert.ok(insideFountain(u,team))
      assert.ok(open(u.x,u.y))
      assert.ok(dist(u,{x:50,y:50})>dist(g.bases[team],{x:50,y:50}))
      assert.ok(route(u,g.bases[team]).length)
      assert.ok(fountains[team].slots.some(p=>dist(p,u)===0))
      g.order(u.spawn)
      assert.deepEqual(g.input.order.goal,u.spawn)
    }
  }
})

test('Recall restores health and mana on the platform, standing by the crystal does not',()=>{
  const g=setup(),p=g.player
  Object.assign(p,{x:g.bases[0].x,y:g.bases[0].y,hp:500,mana:0})
  advance(g,60)
  assert.equal(p.hp,500)
  assert.ok(p.mana<p.maxMana*.01)
  assert.ok(g.toggleRecall(p))
  advance(g,480)
  assert.equal(dist(p,p.spawn),0)
  assert.ok(p.hp>500&&p.mana>p.maxMana*.2)
  assert.equal(guardSpeed(p,g.time),0)
})

test('only ordinary respawn grants decaying Base Guard and a second defeat clears it',()=>{
  const g=setup(),p=g.player
  assert.equal(guardSpeed(p,0),0)
  assert.equal(guardDuration(0),5.5)
  assert.equal(guardDuration(600),8.25)
  assert.equal(guardDuration(1800),11)
  g.hurt(g.heroes[5],p,10000,false,true)
  g.time=p.deadUntil
  g.tick(1/60)
  const end=p.baseGuardUntil
  assert.ok(Math.abs(guardSpeed(p,g.time)-.5)<1e-6)
  assert.ok(Math.abs(guardSpeed(p,(end+g.time)/2)-.25)<1e-6)
  assert.equal(guardSpeed(p,end),0)
  const x=p.x
  g.walk(p,{x:1,y:0},.1)
  assert.ok(Math.abs(p.x-x-p.speed*.15)<1e-5)
  g.hurt(g.heroes[5],p,10000,false,true)
  assert.equal(guardSpeed(p,g.time),0)
})

test('a spring reveals invaders, tracks into edge slots and records physical executions',()=>{
  for(const team of [0,1]){
    const g=setup(),v=g.heroes[team?0:5]
    Object.assign(v,fountains[team].slots[1],{hiddenUntil:5})
    for(const u of g.heroes)if(u.team===team)Object.assign(u,{x:50,y:50})
    assert.equal(g.concealed(v,team),false)
    advance(g,1)
    assert.equal(incomingDefense(g.shots,v),'Fountain shot incoming')
    assert.ok(dist(g.shots[0],g.springs[team])<1)
    advance(g,30)
    assert.equal(v.hp,0)
    assert.equal(g.combatLog[0].by,'Fountain')
    assert.equal(g.combatLog[0].title,'Executed')
    if(team)assert.equal(g.lastRecap.hits[0].type,'physical')
    assert.equal(g.firstBlood,false)
  }
})

test('spring ignores minions and crystal attackers, respects physical immunity, then shoots again',()=>{
  const g=setup(),v=g.player
  g.add(0,'minion',g.heroes[5].spawn,100,0,1)
  Object.assign(v,{x:90,y:10})
  advance(g,60)
  assert.equal(g.springs[1].ready,0)
  Object.assign(v,g.heroes[5].spawn,{immune:g.time+.6})
  advance(g,35)
  assert.equal(v.hp,v.max)
  advance(g,40)
  assert.equal(v.hp,0)
})

test('a retreating bot walks past the crystal to recover at its own fountain',()=>{
  const g=setup(),u=g.heroes[6]
  Object.assign(u,{x:90,y:10,hp:100,retreat:true})
  g.bot=(a,dt)=>{if(a===u)Match.prototype.bot.call(g,a,dt)}
  advance(g,180)
  assert.ok(insideFountain(u,1))
  assert.ok(u.hp>u.max*.3)
})
