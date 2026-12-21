import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {awardXP,catchUpPercent,highestLevel} from '../web/experience.js'
import {xpNeeded} from '../web/skill-order.js'
import {purchase,indexOf} from '../web/equipment.js'
import {monsterReward} from '../web/hunting.js'
import {roamTick} from '../web/roaming.js'
import {claimBoss} from '../web/river.js'

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' vs '+expected)
function setup(){
  const g=new Match(heroes[0])
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  return g
}

test('the highest level across both teams determines the XP bonus, including fallen heroes',()=>{
  for(const index of [2,9]){
    const g=setup(),p=g.player
    Object.assign(g.heroes[index],{hp:0,level:10})
    assert.equal(highestLevel(g),10)
    for(const [level,percent] of [[1,40],[8,40],[9,10],[10,0],[11,0]]){
      p.level=level
      assert.equal(catchUpPercent(g,p),percent)
    }
    g.practice={}
    p.level=4
    awardXP(g,p,10)
    assert.equal(p.xp,10)
    assert.equal(catchUpPercent(g,p),0)
  }
})

test('passive XP snapshots both sides before the first level-up on a tick, including during respawn',()=>{
  for(const hz of [20,30,60]){
    const g=setup(),[first,last]=[g.heroes[0],g.heroes[9]]
    g.time=30
    first.xp=xpNeeded(1)
    Object.assign(last,{hp:0,deadUntil:100})
    g.tick(1/hz)
    assert.equal(first.level,2)
    near(last.xp,1.9/hz)
    for(let i=0;i<hz;i++)g.tick(1/hz)
    near(last.xp,1.9/hz+2.09)
    first.level=3
    for(let i=0;i<hz;i++)g.tick(1/hz)
    near(last.xp,1.9/hz+2.09+2.66)
    assert.equal(last.gold,306)
  }
})

test('a shared wave and camp pay each hero at their own level after sharing and jungle gear',()=>{
  const g=setup(),[p,a,far]=g.heroes
  const pos={x:50,y:50}
  Object.assign(p,pos,{level:1})
  Object.assign(a,pos,{level:2})
  far.level=3
  const m=g.add(1,'minion',pos,10,0,1)
  g.hurt(p,m,1000)
  near(p.xp,52*1.4)
  near(a.xp,52*1.1)
  assert.deepEqual([p.gold,a.gold,far.gold],[354,333,300])
  p.jungle={tier:2}
  monsterReward(g,p,pos,120,120)
  near(p.xp,(52+125)*1.4)
  near(a.xp,(52+96)*1.1)
  assert.deepEqual([p.gold,a.gold,far.gold],[479,397,300])
  assert.equal(far.xp,0)
})

test('roaming income retains fractional XP and keeps gold with the poorest teammate',()=>{
  const g=setup(),[p,a]=g.heroes
  assert.ok(purchase(p,indexOf(1701)))
  a.level=2
  a.gold=1
  g.time=3
  roamTick(g,0)
  assert.equal(p.xp,5.5)
  assert.equal(a.gold,6)
  a.level=3
  g.time=6
  roamTick(g,0)
  assert.equal(p.xp,12.5)
  assert.equal(a.gold,11)
})

test('defeats, towers and river bosses use the same bonus without changing team or range eligibility',()=>{
  const g=setup(),[p,a,far]=g.heroes
  const enemy=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(a,{x:51,y:50,level:2})
  Object.assign(enemy,{x:52,y:50,level:3})
  g.hurt(p,enemy,1e6,false,true)
  assert.deepEqual([p.xp,a.xp,far.xp],[224,176,0])
  g.time=300
  const tower=g.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1)
  g.add(0,'minion',tower,1000,10,1)
  g.hurt(p,tower,1e6)
  assert.deepEqual([p.xp,a.xp,far.xp],[315,247.5,91])
  claimBoss(g,p,g.bosses[1])
  assert.deepEqual([p.xp,a.xp,far.xp],[469,368.5,245])
  assert.equal(enemy.xp,0)
})

test('passive income displays 57 XP at a minute and reaches level 2 on the exact earning tick',()=>{
  for(const hz of [15,30,60,120]){
    const g=setup(),p=g.player
    const first=60*hz,level=first+83*hz/3
    for(let i=0;i<first;i++)g.tick(1/hz)
    assert.equal(p.xp,57,'XP at 1:00 at '+hz+' Hz')
    for(let i=first;i<level-1;i++)g.tick(1/hz)
    assert.equal(p.level,1)
    near(p.xp,140-3/hz)
    g.tick(1/hz)
    assert.equal(p.level,2,'level on tick '+level)
    assert.equal(p.xp,0)
    near(p.levelAt,60+83/3)
    for(let i=level;i<89*hz;i++)g.tick(1/hz)
    assert.equal(p.xp,4)
  }
})

test('fractional XP survives normal payments and stays below a genuinely unmet threshold',()=>{
  const g=setup(),p=g.player
  awardXP(g,p,139.99999)
  g.tick(1/30)
  assert.equal(p.level,1)
  assert.equal(p.xp,139.99999)
  awardXP(g,p,.00001)
  g.tick(1/30)
  assert.equal(p.level,2)
  assert.equal(p.xp,0)
})
