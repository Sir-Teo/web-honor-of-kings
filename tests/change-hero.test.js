import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {changePracticeHero,practiceCommand,practiceTeleport} from '../web/practice.js'
import {indexOf,purchase} from '../web/equipment.js'
import {completeOrder} from '../web/skill-order.js'
import {iceCapacity} from '../web/zhaojun.js'

const pick=id=>heroes.find(h=>h.id===id)
const setup=(h,enemy,settings={})=>new Match(h,settings,null,heroes,null,'Standard',null,enemy)

test('practice replacement spends points according to the incoming hero preference',()=>{
  for(const auto of [false,true]){
    const g=setup(pick(166),pick(152),{auto,autoByHero:{538:!auto}})
    assert.ok(changePracticeHero(g,pick(538),'sprint'))
    assert.equal(g.player.points,auto?3:0)
    assert.ok(changePracticeHero(g,pick(166),'sprint'))
    assert.equal(g.player.points,auto?0:3)
  }
})

test('all 21 picks can replace each other, including switching into a mirror',()=>{
  for(const from of heroes)for(const to of heroes){
    if(from===to)continue
    const g=setup(from,to,{arcana:{},auto:true,orders:{[to.id]:completeOrder([],1)}})
    const old=g.player,enemy=g.heroes[1]
    const before=g.units.indexOf(old),n=g.units.length
    practiceCommand(g,old,'max')
    practiceCommand(g,old,'guard')
    practiceCommand(g,old,'unlimited')
    old.gold=10890.75
    assert.ok(purchase(old,indexOf(1411)))
    const xy={x:old.x,y:old.y}
    old.xp=97
    old.cd[1]=35
    g.time=50
    assert.ok(changePracticeHero(g,to,'sprint'))
    const p=g.player
    assert.equal(g.heroes[1],enemy)
    assert.equal(g.heroes[0],p)
    assert.equal(g.units[before],p)
    assert.equal(g.units.length,n)
    assert.ok(!g.units.includes(old))
    assert.equal(p.hero,to)
    assert.deepEqual([p.common,p.level,p.xp,p.gold,p.bag,p.hp,p.mana],['sprint',15,97,10890.75,[],p.max,p.maxMana])
    assert.deepEqual([p.points,p.ranks,p.cd,p.skillOrder[0]],[0,[6,6,3],[0,0,0],1])
    assert.deepEqual([p.x,p.y,g.time],[xy.x,xy.y,50])
    for(const set of [g.practice.guard,g.practice.unlimited])assert.deepEqual([...set],[p])
    if(to.id===152)assert.equal(p.shield,iceCapacity(p))
    assert.notEqual(p.arcana,enemy.arcana)
    g.tick(1/30)
  }
})

test('manual upgrades, combo comparison and training map survive changing heroes',()=>{
  const g=setup(pick(169),pick(166),{auto:false}),old=g.player,e=g.heroes[1]
  practiceCommand(g,old,'level')
  assert.ok(practiceTeleport(g,80,52,e,true))
  const {zone}=g.practice
  g.hurt(old,e,123,false,true)
  assert.ok(changePracticeHero(g,pick(112),'flash'))
  const p=g.player
  assert.deepEqual([p.ranks,p.points,p.damage],[[0,1,0],4,123])
  g.hurt(p,e,75,false,true)
  assert.deepEqual([g.practice.previous.hero,g.practice.previous.total,g.practice.combo.hero,g.practice.combo.total],
    [old.hero.name,123,p.hero.name,75])
  assert.equal(g.practice.zone,zone)
  assert.ok(g.scouts.includes(zone))
  assert.deepEqual([e.x,e.y],[80,52])
  assert.equal(g.concealed(e,p.team),false)
  assert.ok(g.upgrade(p,2))
})

test('projectiles, channels, delayed attacks and target locks from the old kit are retired',()=>{
  const g=setup(pick(169),pick(166)),old=g.player,e=g.heroes[1]
  assert.ok(g.cast(old,2,{x:1,y:-1}))
  const initial=e.hp
  let hit=false
  g.later(old,.1,()=>hit=true)
  g.input.lock={target:e,life:e.life}
  g.portal.channel={u:old}
  assert.ok(changePracticeHero(g,pick(112),'flash'))
  assert.equal(g.portal.channel,null)
  assert.ok(!g.input.lock)
  g.hurt(old,e,100,false,true)
  for(let i=0;i<60;i++)g.tick(1/30)
  assert.equal(e.hp,initial)
  assert.equal(hit,false)
  assert.equal(g.sunArrows.length,0)
  assert.equal(g.practice.combo,null)
})

test('only an active training match can change to another supplied hero and legal spell',()=>{
  const g=setup(pick(112),pick(169))
  const p=g.player
  for(const [h,key] of [[pick(112),'flash'],[{id:1000},'flash'],[pick(169),'invalid']])
    assert.equal(changePracticeHero(g,h,key),false)
  g.winner=0
  assert.equal(changePracticeHero(g,pick(169),'flash'),false)
  assert.equal(g.player,p)
  assert.equal(changePracticeHero(new Match(pick(112)),pick(169),'flash'),false)
})
