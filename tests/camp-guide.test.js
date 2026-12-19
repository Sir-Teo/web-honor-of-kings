import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open,clearLine} from '../web/nav.js'
import {practiceCamp} from '../web/practice.js'
import {campDetails} from '../web/camp-guide.js'

const setup=()=>new Match(heroes[1],{auto:false},null,heroes,null,'Standard',null,heroes[0])

test('all sixteen practice camps have an unobstructed entry and independent timers',()=>{
  const g=setup(),p=g.player
  const initial=[p.gold,p.xp,g.time,g.wave,g.bosses[0].deadUntil]
  let count=0
  for(const c of g.camps){
    if(c.wild?.small){
      assert.equal(practiceCamp(g,c),false)
      continue
    }
    const pack=c.wild?.pack??[c]
    const other=g.camps.filter(m=>!pack.includes(m))
    const before=()=>other.map(m=>[m.life,m.hp,m.deadUntil])
    const state=before()
    assert.ok(practiceCamp(g,c))
    assert.ok(open(p.x,p.y)&&clearLine(p,c))
    assert.ok(Math.abs(Math.hypot(p.x-c.x,p.y-c.y)-3.9)<1e-4)
    assert.ok(pack.every(m=>m.hp===m.max&&m.deadUntil===g.time&&!m.aggro))
    assert.deepEqual(before(),state)
    assert.deepEqual([p.gold,p.xp,g.time,g.wave,g.bosses[0].deadUntil],initial)
    count++
  }
  assert.equal(count,16)
})

test('a practice restart restores the whole pack and invalidates earlier casts and control',()=>{
  const g=setup(),p=g.player
  const [head,mate]=g.camps.find(m=>m.buff==='cheetah').wild.pack
  g.time=40
  assert.ok(practiceCamp(g,head))
  g.hurt(p,mate,1e6)
  assert.equal(mate.deadUntil,Infinity)
  const id=head.life,gold=p.gold
  assert.equal(head.aggro,p)
  Object.assign(head,{stun:60,hunters:new Map(),burn:{owner:p,next:41,left:2},monsterStrike:{v:p,at:41}})
  g.time=42
  assert.ok(practiceCamp(g,head))
  assert.equal(head.life,id+1)
  assert.equal(p.gold,gold)
  assert.equal(head.stun,0)
  assert.ok(!head.burn&&!head.hunters&&!head.monsterStrike&&!head.aggro)
  assert.ok(mate.hp===mate.max&&!mate.defeat&&mate.wild.pack[0]===head)
  g.golem(head,1/30)
  assert.equal(head.hp,head.max)
})

test('practice resets cannot run during control effects, after victory or in a normal match',()=>{
  const g=setup(),match=new Match(heroes[1])
  assert.equal(practiceCamp(match,match.camps[0]),false)
  assert.equal(practiceCamp(g,match.camps[0]),false)
  g.player.stun=5
  assert.equal(practiceCamp(g,g.camps[0]),false)
  g.time=6
  g.winner=0
  assert.equal(practiceCamp(g,g.camps[0]),false)
  assert.equal(g.camps[0].life,1)
  assert.equal(g.camps[0].hp,0)
})

test('camp details hide unwitnessed deaths and include only the visible part of a pack',()=>{
  const g=new Match(heroes[1])
  const [c,mate]=g.camps.find(m=>m.buff==='boar').wild.pack
  assert.equal(campDetails(g,c).state,'Spawns in 30s')
  g.time=36
  g.golem(c,0);g.golem(mate,0)
  g.concealed=()=>true
  const fog=campDetails(g,c)
  assert.equal(fog.state,'Out of sight')
  g.concealed=m=>m!==mate
  assert.equal(campDetails(g,c).state,'670 HP in sight')
  g.concealed=()=>true
  g.hurt(g.player,c,1e6)
  assert.deepEqual(campDetails(g,c),fog)
  g.hurt(g.player,mate,1e6)
  assert.deepEqual(campDetails(g,c),fog)
  c.wild.observedClear=true
  assert.equal(campDetails(g,c).state,'Spawns in 70s')
})
