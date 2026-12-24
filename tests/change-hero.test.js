import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {startCombo} from '../web/skill-combos.js'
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

test('every practice enemy can replace every other pick without changing the player or bot presets',()=>{
  for(const from of heroes)for(const to of heroes){
    if(from===to)continue
    const spells=Object.freeze({[to.id]:'heal'})
    const orders={[to.id]:completeOrder([],1)}
    const g=new Match(to,{auto:false,arcana:{}},null,heroes,spells,'Standard',{orders},from)
    const [p,old]=g.heroes,slot=g.units.indexOf(old)
    g.time=35
    g.wave=39
    p.common='execute'
    p.cd[2]=42
    practiceCommand(g,old,'level')
    practiceCommand(g,old,'guard')
    practiceCommand(g,old,'unlimited')
    practiceCommand(g,p,'ai')
    old.gold=7800.5
    assert.ok(purchase(old,indexOf(1411)))
    Object.assign(old,{x:54,y:47,xp:32})
    assert.ok(changePracticeHero(g,to,'sprint',1))
    const e=g.heroes[1]
    assert.equal(e,g.units[slot])
    assert.ok(!g.units.includes(old))
    assert.equal(e.hero,to)
    assert.equal(g.player,p)
    assert.equal(g.heroes[0],p)
    assert.deepEqual([p.common,p.cd[2],g.time,g.wave,g.practice.ai],['execute',42,35,39,true])
    assert.deepEqual([e.team,e.level,e.xp,e.x,e.y,e.hp,e.gold,e.bag],[1,5,32,54,47,e.max,7800.5,[]])
    assert.deepEqual([e.points,e.ranks.reduce((a,b)=>a+b),e.skillOrder[0],e.common],[0,5,1,'sprint'])
    assert.notEqual(e.arcana,p.arcana)
    assert.equal(g.practice.botSpells[to.id],'sprint')
    assert.equal(spells[to.id],'heal')
    for(const set of [g.practice.guard,g.practice.unlimited])assert.deepEqual([...set],[e])
    g.tick(1/30)
  }
})

test('changing a defeated opponent starts at mid and keeps the drill, scout and two distinct damage records',()=>{
  const g=setup(pick(142),pick(166)),[p,old]=g.heroes
  assert.ok(startCombo(g,0))
  const drill=g.practice.drill
  assert.ok(practiceTeleport(g,80,52,old,true))
  const {zone}=g.practice
  g.hurt(p,old,1e6,false,true)
  const first=g.practice.combo
  assert.equal(old.hp,0)
  assert.ok(changePracticeHero(g,pick(142),'heal',1))
  const e=g.heroes[1]
  assert.deepEqual([e.x,e.y,e.hp,e.deaths,p.kills],[52,48,e.max,1,1])
  assert.equal(g.practice.drill,drill)
  assert.ok(g.scouts.includes(zone))
  g.hurt(p,e,40,false,true)
  assert.equal(g.practice.previous,first)
  assert.deepEqual([first.opponent,g.practice.combo.opponent,g.practice.combo.total],['Arthur','Angela',40])
  assert.ok(!changePracticeHero(g,pick(142),'sprint',1))
  assert.ok(!changePracticeHero(g,pick(166),'sprint',2))
  assert.equal(g.heroes[1],e)
})

test('a swapped enemy cannot detonate an attached bomb or claim a later tower kill',()=>{
  const g=setup(pick(142),pick(118)),[p,old]=g.heroes
  assert.ok(g.cast(old,0,{x:-1,y:1}))
  for(let i=0;i<30;i++)g.tick(1/30)
  assert.equal(p.bomb?.owner,old)
  assert.equal(p.lastAttacker,old)
  g.lockTarget(old)
  assert.ok(changePracticeHero(g,pick(169),'flash',1))
  assert.ok(!g.input.lock&&!p.bomb&&!p.attackers.has(old))
  for(let i=0;i<100;i++)g.tick(1/30)
  assert.ok(!p.timeSlow)
  g.hurt(g.defenses.find(u=>u.team===1&&u.kind==='tower'),p,1e6)
  assert.equal(old.kills,0)
  assert.ok(!g.combatLog.at(-1).killer)
})

test('old marks and pending skill warnings go away while other abilities and practice scouts stay',()=>{
  const g=setup(pick(166),pick(169)),[p,old]=g.heroes
  assert.ok(practiceTeleport(g,52,48,old,true))
  g.scout(old,p,4,3)
  g.scout(p,old,4,3)
  const playerScout=g.scouts.at(-1)
  g.warn(old,p,2,1)
  const playerWarning=g.warn(p,old,3,1)
  p.holyMark={owner:old,until:5}
  p.burn={owner:old,next:1,left:2}
  assert.ok(changePracticeHero(g,pick(152),'flash',1))
  assert.deepEqual(g.warnings,[playerWarning])
  assert.deepEqual(g.scouts,[g.practice.zone,playerScout])
  assert.ok(!p.holyMark&&!p.burn)
})
