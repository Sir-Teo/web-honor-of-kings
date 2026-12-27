import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {bombAdvice,nearbyBomb,evadeBomb} from '../web/bomb-safety.js'
import {statusList} from '../web/status-list.js'
import {timeBomb} from '../web/projectiles.js'
import {flashThreat} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {open} from '../web/nav.js'
import {tickRate,advanceTime} from '../web/match-clock.js'

const dt=1/tickRate
function arena(){
  const g=new Match(heroes.find(h=>h.id===118))
  const caster=g.player,carrier=g.heroes[5],ally=g.heroes[6],other=g.heroes[7]
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(caster,{x:43,y:50,ranks:[1,1,1]})
  Object.assign(carrier,{x:50,y:50,max:6000,hp:6000})
  Object.assign(ally,{x:51,y:50,max:6000,hp:6000})
  function cast(){
    assert.ok(g.cast(caster,0,{x:1,y:0}))
    for(let i=0;i<30&&!carrier.bomb;i++)g.tick(dt)
    assert.equal(carrier.bomb.radius,timeBomb.blast)
    assert.equal(carrier.bomb.owner,caster)
    return carrier.bomb
  }
  function move(u,n=1){
    let moved
    for(let i=0;i<n;i++){
      g.time=advanceTime(g.time,dt)
      moved=evadeBomb(g,u,dt)
    }
    return moved
  }
  return {g,caster,carrier,ally,other,cast,move}
}

test('a visible countdown warns only endangered heroes, even after the caster disappears',()=>{
  const {g,caster,carrier,ally,cast}=arena()
  const b=cast()
  assert.equal(bombAdvice(g,carrier),undefined)
  assert.equal(nearbyBomb(g),undefined)
  g.player=carrier
  assert.equal(bombAdvice(g,carrier),'Spread out')
  ally.y+=4
  assert.equal(bombAdvice(g,carrier),undefined)
  Object.assign(ally,{x:carrier.x+b.radius,y:carrier.y})
  caster.hiddenUntil=10
  g.player=ally
  assert.ok(g.concealed(caster,ally.team))
  assert.equal(bombAdvice(g,carrier),'Move out')
  assert.equal(nearbyBomb(g),carrier)
  const entry=statusList(g).find(s=>s.key==='nearbyBomb')
  assert.ok(entry.negative)
  assert.ok(entry.detail.includes(carrier.hero.name))
  assert.equal(entry.end,b.until)
  assert.match(entry.detail,/575 magic damage/)
  ally.x+=.001
  assert.equal(nearbyBomb(g),undefined)
  ally.x-=1
  ally.invulnerable=b.until+.01
  assert.equal(nearbyBomb(g),undefined)
  ally.invulnerable=0
  carrier.common='cleanse'
  assert.ok(g.useCommon(carrier))
  assert.equal(nearbyBomb(g),undefined)
  assert.ok(ally.hp<6000)
})

test('a bot separates from a carrier at full simulation speed and stays clear through impact',()=>{
  for(const carrying of [false,true]){
    const {g,carrier,ally,cast}=arena()
    const b=cast(),bot=carrying?carrier:ally
    const step=g.heroBot.bind(g)
    Object.assign(bot,{busy:100,commonReady:100,nextShop:100,range:20,attackAt:100})
    g.bot=(u,t)=>{if(u===bot)step(u,t)}
    for(let i=0;i<91;i++){
      g.tick(dt)
      if(i<30)assert.equal(dist(carrier,ally),1)
      assert.ok(open(bot.x,bot.y))
    }
    assert.ok(g.time>b.until)
    assert.ok(!carrier.bomb)
    assert.ok(carrier.hp<5800)
    assert.equal(ally.hp,6000)
    assert.ok(dist(ally,carrier)>b.radius)
  }
})

test('a wounded carrier starts early and takes one route away from allies on both sides',()=>{
  const {carrier,ally,other,cast,move}=arena()
  const b=cast()
  carrier.hp=1400
  Object.assign(other,{x:49,y:50})
  assert.equal(move(carrier,4),false)
  assert.equal(carrier.y,50)
  assert.equal(move(carrier,3),true)
  move(carrier,32)
  assert.ok(dist(carrier,ally)>b.radius&&dist(carrier,other)>b.radius)
})

test('a marked ally does not cancel a safe recall and an isolated carrier keeps playing',()=>{
  const {g,carrier,ally,cast,move}=arena()
  const b=cast()
  g.time=b.until-.95
  ally.recall=b.until-.01
  assert.equal(move(ally,10),false)
  assert.equal(ally.x,51)
  ally.x+=12
  assert.equal(move(carrier,10),false)
  assert.equal(carrier.x,50)
})

test('an exit avoids an uncovered tower or a second ground warning across the direct path',()=>{
  for(const tower of [true,false]){
    const {g,carrier,ally,cast,move}=arena()
    const b=cast()
    g.time=b.until-1.4
    const obstacle={x:53,y:50,team:0,range:1.5,radius:1.5,at:b.until-.1,hp:1,kind:'tower'}
    if(tower)g.defenses.push(obstacle)
    else g.warnings.push(obstacle)
    for(let i=0;i<38;i++){
      move(ally)
      assert.ok(dist(ally,obstacle)>obstacle.range)
    }
    assert.ok(dist(ally,carrier)>b.radius)
  }
})

test('a moving minion carries the danger with it and an unseen camp cannot disclose its position',()=>{
  const {g,caster,carrier,ally,move}=arena()
  const m=g.add(1,'minion',{x:47,y:50},2000,0,0)
  g.cast(caster,0,{x:1,y:0})
  for(let i=0;i<24;i++)g.tick(dt)
  assert.ok(m.bomb)
  g.player=ally
  assert.equal(nearbyBomb(g),undefined)
  m.x=50
  assert.equal(nearbyBomb(g),m)
  assert.match(statusList(g).find(s=>s.key==='nearbyBomb').detail,/a minion/)
  m.team=2
  g.time=m.bomb.until-1.8
  let hidden=true
  g.concealed=u=>u===m&&hidden
  assert.equal(nearbyBomb(g),undefined)
  assert.equal(move(carrier,8),false)
  hidden=false
  assert.equal(move(carrier,3),false)
  hidden=true
  move(carrier,3)
  hidden=false
  assert.equal(move(carrier,4),false)
  assert.equal(move(carrier,3),true)
})

test('a carrier turns away from an ally just outside the blast instead of trading victims',()=>{
  const {g,carrier,ally,other,cast,move}=arena()
  const b=cast()
  Object.assign(other,{x:46.8,y:50})
  g.time=b.until-1.45
  for(let i=0;i<42;i++){
    move(carrier)
    assert.ok(dist(other,carrier)>b.radius)
  }
  assert.ok(dist(ally,carrier)>b.radius)
})

test('teammates ignore their own bomb on a monster, and a clear player gets no warning after an early death',()=>{
  const {g,caster,carrier,ally,cast,move}=arena()
  const b=cast()
  carrier.team=2
  Object.assign(caster,{x:50,y:51})
  g.time=b.until-1.3
  assert.equal(nearbyBomb(g),undefined)
  assert.equal(move(caster,9),false)
  assert.equal(caster.y,51)
  g.player=ally
  assert.equal(nearbyBomb(g),carrier)
  carrier.hp=0
  b.explode()
  assert.equal(nearbyBomb(g),undefined)
  assert.equal(move(ally,8),false)
  assert.ok(ally.hp<6000)
})

test('Flash carries the bomb to its actual landing and warns before bringing it to an ally',()=>{
  for(const near of [false,true]){
    const {g,caster,carrier,ally,cast}=arena()
    const b=cast()
    g.player=carrier
    carrier.common='flash'
    const dir={x:0,y:-1},point=flashLanding(carrier,dir)
    if(near)Object.assign(ally,point)
    caster.hiddenUntil=20
    caster.revealed=0
    assert.ok(g.concealed(caster,carrier.team))
    const label=near?'Blast near ally':'Bomb follows'
    assert.deepEqual(flashThreat(g,point),{at:b.until,clear:false,label})
    assert.equal(flashThreat(g,point,carrier)?.label,near?label:undefined)
    assert.equal(carrier.bomb,b)
    assert.ok(g.useCommon(carrier,dir))
    assert.ok(dist(carrier,point)<1e-8)
    const taken=carrier.taken
    for(let i=0;i<89;i++)g.tick(dt)
    assert.equal(statusList(g).find(s=>s.key==='timeBomb').timer,'0.03s')
    assert.equal(carrier.taken,taken)
    g.tick(dt)
    assert.ok(carrier.taken>taken)
    assert.equal(ally.taken>0,near)
    assert.ok(!flashThreat(g,point))
  }
})

test('Flash can enter or escape a nearby bomb, even if the thrower is hidden',()=>{
  for(const enter of [false,true]){
    const {g,caster,carrier,ally,cast}=arena()
    const b=cast()
    g.player=ally
    ally.common='flash'
    if(enter)ally.y=54
    caster.hiddenUntil=20
    caster.revealed=0
    const dir={x:0,y:-1},point=flashLanding(ally,dir)
    assert.deepEqual(flashThreat(g,point),{at:b.until,clear:!enter,label:enter?'In bomb blast':'Clears blast'})
    g.settings.shotWarnings=false
    assert.equal(flashThreat(g,point),undefined)
    g.settings.shotWarnings=true
    ally.shroud=b.until+.1
    assert.equal(flashThreat(g,point),undefined)
    ally.shroud=0
    assert.ok(g.useCommon(ally,dir))
    for(let i=0;i<89;i++)g.tick(dt)
    assert.equal(statusList(g).find(s=>s.key==='nearbyBomb')?.timer,enter?'0.03s':undefined)
    g.tick(dt)
    assert.equal(ally.taken>0,enter)
    assert.ok(!carrier.bomb)
  }
})
