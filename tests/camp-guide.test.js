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

test('the map prices the full camp at kill time even for old spawns or hidden members',()=>{
  for(const [time,buff,gold,xp] of [
    [60,'azure',102,120],[89.99,'crimson',102,120],[90-1e-10,'azure',103,128],
    [600,'azure',127,270],[720,'azure',133,270],[1200,'azure',133,270],
    [720,'boar',77,180],[720,'bear',75,236]
  ]){
    const g=new Match(heroes[1]),p=g.player
    const camp=g.camps.find(m=>m.buff===buff)
    const pack=camp.wild?.pack??[camp]
    g.time=30
    for(const m of pack)g.golem(m,0)
    g.time=time
    g.concealed=()=>true
    const before=p.gold
    for(const m of pack){
      assert.equal(campDetails(g,camp).gold,gold)
      g.hurt(p,m,1e6,false,true)
    }
    assert.equal(p.gold-before,gold,buff+' at '+time)
    assert.equal(p.xp,xp)
  }
})

test('sharing and jungle gear apply once to the grown reward for a fresh spawn',()=>{
  const g=new Match(heroes[1]),[p,a]=g.heroes,c=g.camps[0]
  g.time=720
  g.golem(c,0)
  Object.assign(p,c.spawn,{jungle:{tier:2},gold:0})
  Object.assign(a,c.spawn,{gold:0})
  g.hurt(p,c,1e6,false,true)
  assert.deepEqual([p.gold,a.gold],[138,71])
  assert.deepEqual([p.xp,a.xp],[281,216])
  assert.equal(g.fx.find(f=>f.kind==='gold').text,'+138g')
})

test('solo map quotes match actual per-monster payouts through gear, scaling and catch-up',()=>{
  for(const time of [30,240,720])for(const tier of [0,1,2,3,'roam']){
    const g=new Match(heroes[1]),p=g.player
    g.time=time
    g.heroes[5].level=time===30?1:time===240?2:3
    if(tier==='roam')p.roam={tier:1}
    else if(tier)p.jungle={tier}
    const seen=new Set()
    for(const c of g.camps){
      if(c.side!==0||c.wild&&c.wild.pack[0]!==c)continue
      seen.add(c.buff)
      const members=c.wild?.pack??[c]
      for(const m of members)g.golem(m,0)
      Object.assign(p,c.spawn)
      const {gold,xp}=p
      const quote=campDetails(g,c)
      assert.deepEqual([p.gold,p.xp],[gold,xp])
      if(time===30&&tier===2&&c.buff==='boar')assert.deepEqual([quote.gold,quote.xp],[71,105])
      for(const m of members)g.hurt(p,m,1e6,false,true)
      const label=[c.buff,time,tier].join(' ')
      assert.equal(p.gold-gold,quote.gold,label)
      assert.ok(Math.abs(p.xp-xp-quote.xp)<1e-6,label)
    }
    assert.equal(seen.size,8)
  }
})

test('resetting a pack removes its flying shots and preserves unrelated combat',()=>{
  for(const kind of ['lizard','boar']){
    const g=setup(),p=g.player,m=g.camps.find(c=>c.buff===kind)
    assert.ok(practiceCamp(g,m))
    m.aggro=p
    g.golem(m,0)
    g.time=m.monsterStrike.at
    g.golem(m,0)
    assert.ok(g.shots.some(s=>s.u===m&&(s.quill||s.venom)))
    const outside={u:g.heroes[1],v:p}
    g.shots.push(outside)
    assert.ok(practiceCamp(g,m))
    assert.deepEqual(g.shots,[outside])
  }
})
