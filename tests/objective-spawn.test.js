import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {tickRate} from '../web/match-clock.js'
import {arrivingSite,firstSpawn,shadowSpawn,stormSpawn} from '../web/river-clock.js'
import {riverSpawns,riverTick} from '../web/river.js'
import {sideSpawns,sideTick} from '../web/portal.js'

const dt=1/tickRate

function match(id=166){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  return g
}

function press(g){
  g.input.attack=g.input.attackPressed=true
  g.tick(dt)
  g.input.attack=false
}

test('one melee or ranged press on the first active tick hits the arriving objective',()=>{
  for(const id of [166,169])for(const at of [30,60,firstSpawn,shadowSpawn,stormSpawn]){
    const g=match(id),p=g.player
    g.time=at-2*dt
    g.tick(dt)
    const b=at===30?g.falcon:at===60?g.sprite:at===stormSpawn?g.storm:g.bosses[0]
    const site=b.boss?arrivingSite(b):b.spawn
    Object.assign(p,{x:site.x-1,y:site.y})
    assert.equal(b.hp,0)
    press(g)
    const label=p.hero.name+' at '+at
    assert.equal(p.attackAt,at,label)
    assert.ok(p.lastStrike?.target===b,label)
    for(let i=0;i<20;i++)g.tick(dt)
    assert.ok(b.hp>0&&b.hp<b.max,label)
  }
})

test('Sprite respawn closes the portal and accepts an attack at the exact return tick',()=>{
  const g=match(),b=g.sprite
  g.time=60+10*dt
  sideTick(g,b,0)
  Object.assign(g.player,b.spawn)
  g.hurt(g.player,b,1e6,false,true)
  assert.ok(g.portal.open)
  // Adding 60 directly to the kill time would overshoot this tick.
  g.time=120+9*dt
  press(g)
  assert.equal(g.time,120+10*dt)
  assert.equal(g.portal.open,false)
  assert.equal(b.hp,6184)
  assert.ok(g.player.lastStrike?.target===b)
})

test('Sprite leaves before a 10:00 attack or scheduled hit can claim it',()=>{
  for(const scheduled of [false,true]){
    const g=match(),b=g.sprite,life=b.life
    g.time=600-2*dt
    g.tick(dt)
    Object.assign(g.player,b.spawn)
    assert.ok(g.attackTarget()===b)
    if(scheduled)g.later(g.player,dt,()=>g.hurt(g.player,b,1e6,false,true))
    press(g)
    assert.equal(g.player.attackAt,undefined)
    assert.equal(b.departedAt,600)
    assert.equal(b.life,life+1)
    assert.equal(g.objectives.length,0)
    assert.equal(g.portal.open,false)
  }
})

test('a second lifecycle check cannot repeat an arrival or take an extra combat turn',()=>{
  const g=match(),b=g.bosses[0],f=g.falcon,notices=[]
  g.notice=text=>notices.push(text)
  g.time=firstSpawn
  riverTick(g,b,0)
  sideTick(g,f,0)
  assert.ok(b.hp&&f.hp)
  Object.assign(g.player,b.spawn)
  g.hurt(g.player,b,100)
  const hp=b.hp
  let turns=0
  g.attack=()=>turns++
  riverSpawns(g)
  sideSpawns(g)
  assert.equal(turns,0)
  riverTick(g,b,dt)
  assert.equal(turns,1)
  assert.equal(b.hp,hp)
  assert.equal(notices.length,1)
})

test('the Sprite spawner stops before 4:00 without removing the last living Sprite',()=>{
  for(const offset of [-dt,0,dt]){
    const g=match(),s=g.sprite
    g.time=60
    sideSpawns(g)
    assert.equal(s.max,5385)
    Object.assign(g.player,s.spawn)
    g.time=180+offset
    g.hurt(g.player,s,1e6,false,true)
    assert.equal(s.deadUntil,offset<0?240-dt:Infinity)
    g.time=240-dt
    g.tick(dt)
    assert.equal(g.portal.open,offset>=0)
    assert.equal(!!s.hp,offset<0)
    if(offset<0){
      assert.equal(s.max,7367)
      g.hurt(g.player,s,1e6,false,true)
    }
    assert.equal(s.deadUntil,Infinity)
    g.time=599
    g.tick(dt)
    assert.equal(g.portal.owner,g.player)
    assert.equal(s.hp,0)
    g.time=600-dt
    g.tick(dt)
    assert.equal(g.portal.open,false)
    assert.equal(g.portal.owner,null)
  }
})
