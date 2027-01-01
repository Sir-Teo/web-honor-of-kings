import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {practiceBoss,practiceRiver,restoreRiverClock,refreshCamps,practiceReign,practiceVanguard} from '../web/practice.js'
import {nextPit,riverPhase,riverTick} from '../web/river.js'
import {arrivingSite,riverEntrance} from '../web/river-clock.js'
import {riverSites} from '../web/assets/terrain/camps.js'
import {open} from '../web/nav.js'

function setup(){
  const g=new Match(heroes[1],{auto:false},null,heroes,null,'Standard',null,heroes[0])
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  advance(3)
  return {g,p:g.player,advance}
}

test('every river stage and pit can start from mid without changing other clocks or rewarding a reset',()=>{
  const {g,p,advance}=setup(),units=g.units.slice()
  const before=()=>[p.gold,p.xp,g.time,g.wave,g.seed,g.objectives.length,...g.camps.map(c=>c.deadUntil)]
  for(const stage of [0,1,2,0])for(const pit of [0,1]){
    const snapshot=before()
    assert.ok(practiceRiver(g,stage,pit))
    const storm=stage===2,b=g.bosses[storm?0:pit]
    assert.deepEqual(before(),snapshot)
    assert.equal(g.bosses.length,storm?1:2)
    assert.equal(b.hp,[14636,pit?54340:52250,98000][stage])
    const site=riverSites[b.buff][storm?pit:stage]
    assert.deepEqual([b.x,b.y],[site.x,site.y])
    assert.ok(open(p.x,p.y)&&Math.abs(Math.hypot(p.x-b.x,p.y-b.y)-5.5)<.01)
    assert.ok(units.every((u,i)=>g.units[i]===u))
    advance(2)
    assert.ok(!b.aggro&&!b.impact)
    assert.deepEqual(g.units.filter(u=>u.boss&&u.hp),g.bosses)
  }
})

test('retry removes threats, missiles, active attacks and queued moves from the previous drill',()=>{
  const {g,p,advance}=setup(),[a,b]=g.bosses
  practiceRiver(g,1,0,'sweep')
  a.hp-=100
  practiceRiver(g,1,1,'pulse')
  assert.equal(a.hp,52150)
  advance(32)
  assert.equal(b.impact.count,6)
  g.hurt(p,b,20)
  assert.equal(b.aggro,p)
  g.shots.push({u:b,v:p},{u:p,v:b})
  assert.ok(practiceBoss(g,b,'slam'))
  assert.equal(g.shots.length,0)
  assert.ok(!b.aggro&&!b.threat&&!b.impact)
  advance(5)
  assert.ok(practiceRiver(g,2,0,'slam'))
  assert.ok(!g.queue.some(job=>job.u===b))
  advance(32)
  assert.ok(g.storm.action==='Spell1'&&g.storm.impact)
  assert.ok(practiceBoss(g,g.storm,'slam'))
  assert.ok(!g.storm.impact&&g.storm.action==='Idle')
  advance(32)
  assert.ok(g.storm.action==='Spell1'&&g.storm.impact)
  advance(35)
  assert.ok(p.hp<p.max)
})

test('an early dragon awards its base shield and returns to the selected pit',()=>{
  const {g,p}=setup(),dragon=g.storm
  practiceRiver(g,2,1)
  g.hurt(p,dragon,1e6)
  assert.equal(dragon.hp,0)
  assert.equal(p.stormShield,Math.round(p.max*.2))
  assert.equal(dragon.deadUntil,g.time+180)
  assert.ok(riverEntrance(dragon,dragon.deadUntil-2))
  assert.equal(arrivingSite(dragon),riverSites.storm[1])
  g.time=dragon.deadUntil
  riverTick(g,dragon,0)
  assert.equal(dragon.spawn,g.pits[1])
  assert.equal(dragon.hp,98000)
  assert.ok(g.tempestWaves[0])
  practiceRiver(g,0,0)
  g.hurt(p,g.bosses[0],1e6)
  assert.equal(g.vanguards[0],2)
  assert.ok(!g.tempestWaves[0])
})

test('fixed stages keep their occupants and respawn sites through natural upgrades and retirements',()=>{
  for(const stage of [0,1,2]){
    const {g,p}=setup()
    practiceRiver(g,stage,0)
    const b=g.bosses[0]
    for(const time of [236,570,596,600,1170,1196,1200]){
      g.time=time
      riverPhase(g)
      for(const u of g.units.filter(u=>u.boss))riverTick(g,u,0)
      assert.equal(g.bosses[0],b)
      assert.equal(b.hp,[14636,52250,98000][stage])
      for(const u of g.units.filter(u=>u.boss&&!g.bosses.includes(u))){
        assert.ok(!u.hp&&!riverEntrance(u,time))
      }
    }
    g.hurt(p,b,1e6)
    if(stage!==2)assert.equal(nextPit(g,b).dark,stage===1)
    assert.ok(riverEntrance(b,b.deadUntil-2))
    assert.equal(arrivingSite(b),stage===2?riverSites.storm[0]:riverSites.overlord[stage])
    g.time=b.deadUntil
    riverTick(g,b,0)
    assert.equal(b.hp,[23941,54725,98000][stage])
  }
})

test('restoring the match clock honors both gaps and reuses actors even beyond 20 minutes',()=>{
  for(const [t,hp] of [[10,0],[240,14636],[570,0],[599,0],[600,52250],[1170,0],[1199,0],[1200,98000],[1330,98000]]){
    const {g,p}=setup(),fixed=g.bosses
    g.time=t
    riverPhase(g)
    for(const b of g.bosses)riverTick(g,b,0)
    assert.ok(practiceRiver(g,t<1200?2:0,1,'slam'))
    const here=[p.x,p.y]
    assert.ok(restoreRiverClock(g))
    assert.ok(!restoreRiverClock(g))
    assert.equal(g.time,t)
    assert.deepEqual([p.x,p.y],here)
    assert.equal(g.bosses[0],t>=1200?g.storm:fixed[0])
    assert.ok(g.bosses.every(b=>b.hp===(t===600&&b.buff==='tyrant'?54340:hp)&&!b.training))
    assert.equal(g.units.filter(u=>u.boss).length,3)
    assert.ok(!g.queue.some(job=>job.u?.boss))
    if(t===599)assert.ok(riverEntrance(fixed[0],t))
    if(t===1199)assert.ok(riverEntrance(g.storm,t))
  }
})

test('refresh all restores both jungles at current growth without moving or resetting the river',()=>{
  const {g,p}=setup()
  g.time=125
  practiceRiver(g,1,0)
  const a=g.bosses[0],c=g.camps.find(c=>c.buff==='cheetah'),mate=c.wild.pack[1]
  a.hp-=200
  const initial=[p.x,p.y,p.gold,g.wave,a.hp,a.life]
  c.wild.observedClear=true
  g.shots.push({u:mate,v:p},{u:p,v:a})
  g.input.autoTarget={target:mate}
  assert.ok(refreshCamps(g))
  assert.ok(!g.input.autoTarget&&!c.wild.observedClear)
  assert.deepEqual(g.shots.map(s=>s.v),[a])
  assert.ok(g.camps.every(c=>c.hp===c.max&&c.hp>0&&c.deadUntil===g.time))
  assert.equal(mate.max,2340)
  assert.deepEqual([p.x,p.y,p.gold,g.wave,a.hp,a.life],initial)
})

test('no schedule changes on invalid requests, failed teleports or in 5v5',()=>{
  const match=new Match(heroes[0]),{g,p}=setup()
  assert.ok(!practiceRiver(match,2,1)&&!restoreRiverClock(match)&&!refreshCamps(match))
  assert.ok(!practiceRiver(g,3,0)&&!practiceRiver(g,0,-1)&&!practiceRiver(g,2,0,'sweep'))
  p.stun=g.time+2
  assert.ok(!practiceRiver(g,2,1))
  p.stun=p.hp=0
  assert.ok(!practiceRiver(g,1,1))
  assert.ok(!g.practice.river&&!g.storm.hp&&g.bosses.every(b=>!b.hp&&b.life===1))
})

test('practice can grant a single early summon without claiming a boss, moving, or changing the river',()=>{
  const {g,p}=setup()
  const state=()=>[p.x,p.y,p.gold,p.xp,g.time,g.wave,g.objectives.length,g.practice.river,
    g.vanguards.slice(),...g.bosses.map(b=>[b.hp,b.deadUntil])]
  const initial=state()
  assert.equal(practiceVanguard(new Match(heroes[0])),false)
  p.stun=1
  assert.equal(practiceVanguard(g),false)
  p.stun=0
  assert.equal(practiceVanguard(g),true)
  assert.equal(p.summonAt,g.time)
  assert.equal(p.summonUntil,g.time+60)
  assert.deepEqual(state(),initial)
  assert.equal(practiceVanguard(g),false)
  p.summonUntil=0
  g.paths[0]={until:g.time+60}
  assert.equal(practiceVanguard(g),false)
})

test('Try Reign grants only the selected Tyrant reward without resetting combat or the active cooldown',()=>{
  assert.equal(practiceReign(new Match(heroes[0]),0),false)
  for(const stage of [0,1]){
    const {g,p}=setup()
    const state=()=>[p.x,p.y,p.gold,p.xp,p.primalUntil,g.time,g.wave,g.objectives.length,
      g.practice.river,...g.bosses.map(b=>[b.hp,b.deadUntil]),g.heroes[1].reign]
    const initial=state()
    assert.equal(practiceReign(g,2),false)
    p.stun=g.time+1
    assert.equal(practiceReign(g,stage),false)
    p.stun=0
    assert.equal(practiceReign(g,stage),true)
    assert.equal(p.darkReign,stage===1)
    assert.equal(p.reign,g.time+90)
    assert.equal(p.boltReady,0)
    p.boltReady=g.time+2
    assert.equal(practiceReign(g,1-stage),false)
    assert.equal(p.boltReady,g.time+2)
    assert.deepEqual(state(),initial)
    g.time=p.reign
    assert.equal(practiceReign(g,1-stage),true)
    assert.equal(p.darkReign,stage===0)
  }
})

test('the fight prompt clears on the first attack or spell without hiding a newer notice',()=>{
  for(const stage of [0,1,2])for(const mode of ['attack','spell','other','notice']){
    const {g,p}=setup()
    assert.ok(practiceRiver(g,stage,1))
    const b=stage===2?g.storm:g.bosses[1]
    assert.match(g.message,/Attack to engage/)
    assert.ok(g.until>g.time)
    if(mode==='notice')g.notice('New objective')
    if(mode==='other')g.hurt(p,g.heroes[1],20)
    else if(mode==='attack')g.attack(p,b)
    else g.hurt(p,b,100,true)
    if(mode==='attack'||mode==='spell'){
      assert.equal(g.until,g.time)
      assert.equal(g.practice.engage,null)
      if(mode==='attack')assert.equal(b.hp,b.max)
    }else assert.ok(g.until>g.time)
    if(mode==='notice')assert.equal(g.message,'New objective')
  }
})
