import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {allyState} from '../web/allies.js'
import {respawnDelay,respawnProgress,respawnSeconds} from '../web/respawn.js'
import {scoreSignal} from '../web/score-signals.js'
import {indexOf,purchase} from '../web/equipment.js'
import {jungleTarget} from '../web/jungle.js'

test('5v5 respawns grow with the match clock from eight seconds to one minute',()=>{
  for(const [time,delay] of [[0,8.1],[30,8.1],[59.99,8.1],[60,9.75],[239,18],[240,20.4],
    [600,34.8],[900,46.8],[1200,46.8],[1230,47.239],[1259,47.239],[1260,47.679],[2100,60],[7200,60]])
    assert.equal(respawnDelay(time),delay,'defeat at '+time)
  for(let t=1;t<=2160;t++)assert.ok(respawnDelay(t)>=respawnDelay(t-1))
})

test('a fractional tick cannot add an extra second to the HUD, portraits or signals',()=>{
  const g=new Match(heroes[0]),p=g.player
  g.time=60
  g.hurt(g.heroes[5],p,1e6)
  g.time=60.75-1e-12
  assert.equal(respawnSeconds(p.deadUntil,g.time),9)
  assert.equal(allyState(g,p).seconds,9)
  assert.ok(scoreSignal(g,p,'hero'))
  assert.match(g.scoreMessage.text,/Reviving in 9s/)
  assert.equal(respawnSeconds(p.deadUntil,p.deadUntil-1e-12),0)
  assert.equal(respawnSeconds(p.deadUntil,p.deadUntil-.001),1)
})

test('a death just before a threshold keeps its deadline through level-ups and signals',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.time=239
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.hurt(e,p,1e6)
  assert.equal(p.deadUntil,257)
  assert.equal(respawnProgress(p,g.time),1)
  p.xp=10000
  g.tick(1)
  assert.ok(p.level>1)
  assert.equal(allyState(g,p).seconds,17)
  assert.ok(scoreSignal(g,p,'hero'))
  assert.match(g.scoreMessage.text,/Reviving in 17s/)
  assert.ok(Math.abs(respawnProgress(p,248)-.5)<1e-6)
  g.time=256.9
  g.tick(.09)
  assert.equal(p.hp,0)
  g.tick(.01)
  assert.equal(p.hp,p.max)
  assert.equal(dist(p,p.spawn),0)
  assert.equal(respawnProgress(p,g.time),0)
})

test('both teams share the same delay regardless of level, while practice stays short',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  g.time=1200
  e.level=15
  g.hurt(e,p,1e6)
  g.hurt(g.heroes[1],e,1e6)
  assert.equal(p.deadUntil,1246.8)
  assert.equal(e.deadUntil,p.deadUntil)
  const training=new Match(heroes[0],{},null,heroes,null,null,null,heroes[1])
  training.time=1200
  training.hurt(training.heroes[1],training.player,1e6)
  assert.equal(training.player.deadUntil,1206+training.player.level)
})

function jungler(time,team=0){
  const g=new Match(heroes[0])
  const u=g.heroes.find(h=>h.team===team&&h.hero.lane==='Jungle')
  g.wave=Infinity
  g.time=time
  g.bot=(v,dt)=>{if(v===u)g.heroBot(v,dt)}
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,step}
}

test('a Sanctuary revival near a reset boss does not pull it again while leaving the pit',()=>{
  for(const retreat of [false,true]){
    const {g,u,step}=jungler(260)
    const b=g.bosses[0]
    Object.assign(u,{x:b.x-5,y:b.y,level:12,gold:5000})
    assert.ok(purchase(u,indexOf(1337)))
    Object.assign(u,{hp:u.max,mana:u.maxMana,gold:0})
    step(1)
    assert.equal(u.camp,b)
    g.hurt(u,b,50)
    if(retreat)u.mana=0
    u.hp=1
    g.hurt(b,u,b.atk)
    step(59)
    assert.ok(u.sanctuary&&!b.aggro&&b.hp===b.max)
    step(1)
    assert.ok(u.hp>0&&u.hp<u.max*.65)
    assert.equal(u.retreat,retreat)
    assert.ok(!b.aggro)
    if(!retreat)assert.equal(u.camp,jungleTarget(g,u))
    step(90)
    assert.ok(!b.aggro&&b.hp===b.max)
  }
})

test('a returning jungler reconsiders a live camp when river bosses spawn during defeat',()=>{
  for(const team of [0,1]){
    const {g,u,step}=jungler(225,team)
    step(1)
    const camp=u.camp
    assert.ok(camp.hp&&!camp.boss)
    g.hurt(g.heroes[team?0:5],u,1e6)
    g.time=u.deadUntil-1/30
    step(1)
    assert.ok(u.hp&&camp.hp&&jungleTarget(g,u).boss)
    assert.equal(u.camp,jungleTarget(g,u))
  }
})
