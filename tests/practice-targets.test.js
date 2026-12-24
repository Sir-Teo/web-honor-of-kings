import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {changePracticeHero,placeTargets,practiceCommand,practiceTeleport,targetSpots} from '../web/practice.js'
import {open} from '../web/nav.js'

const hero=id=>heroes.find(h=>h.id===id)
const setup=(pick=hero(152),enemy=hero(166))=>new Match(pick,{groupAim:true},null,heroes,null,'Standard',null,enemy)
const advance=(g,n)=>{for(let i=0;i<n;i++)g.tick(1/30)}

test('training formations fit open ground with unique opponent identities for every pairing',()=>{
  for(const player of heroes)for(const enemy of heroes){
    const g=setup(player,enemy),units=g.units.length
    for(const key of ['pair','triangle','line','arc','pair']){
      assert.ok(placeTargets(g,key))
      const team=g.heroes.slice(1)
      assert.equal(new Set(team.map(u=>u.hero.id)).size,team.length)
      assert.deepEqual(team.map(u=>[u.x,u.y]),targetSpots[key])
      assert.ok(team.every(u=>open(u.x,u.y)&&!g.concealed(u,0)&&u.hp===u.max&&u.level===4))
      assert.equal(g.units.length,units+team.length-1)
      assert.ok(g.heroes.every(u=>g.units.includes(u)))
    }
    assert.ok(placeTargets(g,'clear'))
    assert.equal(g.units.length,units)
    assert.deepEqual(g.heroes.map(u=>u.hero),[player,enemy])
  }
})

test('one tap freezes the triangle and tallies each target, then the same unassisted tap hits one',()=>{
  const g=setup(),p=g.player
  placeTargets(g,'triangle')
  assert.ok(g.cast(p,1))
  advance(g,40)
  const c=g.practice.combo
  assert.equal(c.targets.size,3)
  assert.equal(c.total,p.damage)
  assert.equal(c.hits,3)
  for(const v of g.heroes.slice(1)){
    assert.ok(v.frozen>g.time)
    const hit=c.targets.get(v.hero.id)
    assert.deepEqual(hit.split,[0,hit.total,0])
    assert.deepEqual(hit.split,v.practiceFrom[p.hero.id])
    assert.deepEqual(hit.split,p.damageTo[v.hero.id])
    assert.equal(hit.hits,1)
  }
  assert.ok(!placeTargets(g,'line'))
  assert.equal(g.practice.formation,'triangle')
  advance(g,80)
  assert.ok(placeTargets(g,'triangle'))
  g.settings.groupAim=false
  assert.ok(g.cast(p,1))
  advance(g,40)
  assert.equal(g.practice.previous,c)
  assert.equal(g.practice.combo.targets.size,1)
  assert.equal(g.practice.combo.total+c.total,p.damage)
})

test('repositioning resets the drill without resetting gold, training switches, waves or time',()=>{
  const g=setup(),[p,e]=g.heroes
  g.time=23
  g.wave=37
  practiceCommand(g,e,'level')
  practiceCommand(g,p,'unlimited')
  practiceCommand(g,p,'gold')
  practiceCommand(g,p,'ai')
  assert.ok(practiceTeleport(g,80,50,e,true))
  const zone=g.practice.zone
  p.cd[1]=40
  p.hp=p.mana=1
  assert.ok(placeTargets(g,'line'))
  assert.ok(!g.practice.zone&&!g.scouts.includes(zone))
  assert.equal(g.practice.ai,false)
  assert.ok(g.practice.unlimited.has(p))
  assert.deepEqual([p.gold,p.hp,p.mana,p.cd[1],g.time,g.wave],[10300,p.max,p.maxMana,0,23,37])
  const extras=g.heroes.slice(2)
  assert.ok(extras.every(u=>u.level===5))
  practiceCommand(g,e,'ai')
  const calls=new Set()
  g.bot=u=>calls.add(u)
  advance(g,3)
  assert.ok(calls.has(e)&&extras.every(u=>!calls.has(u)))
})

test('a lethal area hit still belongs to one run and targets respawn in assigned slots',()=>{
  const g=setup(),[p,e]=g.heroes
  placeTargets(g,'triangle')
  const u=g.heroes[2]
  g.hurt(p,e,1e6,false,true)
  g.hurt(p,u,60,false,true)
  const first=g.practice.combo
  assert.equal(first.targets.size,2)
  assert.equal(first.total,e.max+60)
  practiceCommand(g,e,'restore')
  assert.deepEqual([e.x,e.y],targetSpots.triangle[0])
  g.hurt(p,e,100,false,true)
  assert.equal(g.practice.previous,first)
  assert.equal(g.practice.combo.total,100)
  g.hurt(p,u,1e6,false,true)
  advance(g,330)
  assert.deepEqual([u.x,u.y,u.hp],[...targetSpots.triangle[1],u.max])
})

test('swaps, clearing, and re-adding never leave stale target locks or incoming damage',()=>{
  const g=setup(),[p,e]=g.heroes
  placeTargets(g,'pair')
  const u=g.heroes[2]
  assert.ok(!changePracticeHero(g,u.hero,'flash',1))
  g.hurt(p,u,500,false,true)
  assert.ok(!e.practiceFrom)
  assert.ok(changePracticeHero(g,hero(142),'flash',1))
  const next=g.heroes[1]
  assert.deepEqual([next.x,next.y],targetSpots.pair[0])
  g.hurt(p,next,40,false,true)
  assert.equal(g.practice.combo.total,40)
  g.lockTarget(u)
  g.shots.push({u:p,v:u})
  assert.ok(placeTargets(g,'clear'))
  assert.ok(!g.input.lock&&!g.shots.length&&!g.units.includes(u)&&u.retired)
  assert.ok(!next.trainingSpot)
  assert.equal(p.damage,540)
  assert.ok(placeTargets(g,'pair'))
  assert.ok(!g.heroes[2].practiceFrom)
  assert.deepEqual(next.practiceFrom[p.hero.id],[0,0,40])
})

test('invalid commands, casting locks and completed or competitive matches are untouched',()=>{
  const g=setup()
  for(const name of ['clear','unknown','toString',null])assert.ok(!placeTargets(g,name))
  g.player.busy=1
  assert.ok(!placeTargets(g,'pair'))
  assert.equal(g.heroes.length,2)
  g.player.busy=0
  g.winner=0
  assert.ok(!placeTargets(g,'pair'))
  const normal=new Match(heroes[0])
  assert.ok(!placeTargets(normal,'pair')&&!placeTargets(normal,'clear'))
  assert.equal(normal.heroes.length,10)
})
