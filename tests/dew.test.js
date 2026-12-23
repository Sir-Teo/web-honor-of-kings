import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf} from '../web/equipment.js'
import {pulseVisible} from '../web/healing-effects.js'

function lane(){
  const g=new Match(heroes[1]),p=g.player,d=g.dew[1],a=g.heroes[2],enemy=g.heroes[5]
  g.time=60
  Object.assign(p,{x:d.x,y:d.y,hp:500,mana:0})
  Object.assign(a,{x:d.x+3,y:d.y,hp:500,mana:0})
  const finish=()=>{for(const job of g.queue.splice(0))job.fn()}
  return {g,p,d,a,enemy,finish}
}

function gem(u){
  u.gold=1000
  purchase(u,indexOf(1701))
  assert.equal(u.roam.tier,1)
}

test('Dew snapshots level and bonus health, but healing reduction applies per pulse',()=>{
  const {g,p,d,finish}=lane()
  p.level=15;p.bonus={health:1000};p.wounded=61
  g.collectDew()
  assert.equal(p.hp,730)
  assert.equal(p.mana,72)
  assert.deepEqual(g.queue.map(j=>j.at),[61,62,63,64])
  p.bonus.health=0
  g.time=64;finish()
  assert.equal(p.hp,730+4*460)
  assert.equal(p.mana,360)
  g.time=134.99;g.collectDew()
  assert.equal(d.ready,135)
  g.time=135;g.collectDew()
  assert.equal(d.ready,210)
})

test('Dew regrowth and both healing effects end on the exact pickup tick phase',()=>{
  for(let tick=1800;tick<1830;tick++){
    const {g,p,a,d}=lane()
    gem(p)
    g.time=tick/30
    g.collectDew()
    const regrow=tick+75*30
    assert.equal(d.ready,regrow/30)
    assert.equal(p.dewUntil,(tick+5*30)/30)
    assert.equal(a.sharedDewUntil,p.dewUntil)
    const healed=p.hp
    g.time=(regrow-1)/30
    g.collectDew()
    assert.equal(p.hp,healed)
    g.time=regrow/30
    g.collectDew()
    assert.ok(p.hp>healed)
  }
})

test('roaming collector gives one nearby injured teammate an independent 60% recovery',()=>{
  const {g,p,a,enemy,finish}=lane()
  gem(p)
  const [,closer,,remote,dead]=g.heroes
  for(const [u,dist,hp] of [[closer,2,1500],[remote,8.1,1],[dead,4,0],[enemy,2,1]])
    Object.assign(u,{x:p.x+dist,y:p.y,hp})
  g.collectDew()
  assert.equal(p.hp,725)
  assert.equal(a.hp,635)
  assert.equal(a.sharedDewUntil,65)
  a.x+=25
  g.hurt(enemy,a,1,false,true)
  finish()
  assert.equal(a.hp,1174)
  assert.equal(a.mana,48)
  assert.equal(p.healing,675)
  assert.equal(p.hp,1625)
  assert.deepEqual([closer.hp,remote.hp,dead.hp,enemy.hp],[1500,1,0,1])
})

test('a lane hero shares with a nearby gem holder and honors both resource caps',()=>{
  const {g,p,a,finish}=lane()
  gem(a)
  const other=g.heroes[1]
  Object.assign(other,{x:p.x+2,y:p.y,hp:1})
  a.hp=a.max-5;a.mana=a.maxMana-1
  g.collectDew()
  finish()
  assert.equal(a.hp,a.max)
  assert.equal(a.mana,a.maxMana)
  assert.equal(p.healing,5)
  assert.equal(other.hp,1)
  assert.equal(p.hp,1625)
})

test('only enemy hero or defense HP damage cancels direct Dew pulses and effects',()=>{
  for(const kind of ['hero','tower','minion','shield']){
    const {g,p,enemy,finish}=lane()
    const tower=g.defenses.find(t=>t.team&&t.kind==='tower')
    g.collectDew()
    const fx=g.fx.find(f=>f.source==='dew')
    if(kind==='shield')p.shield=1000
    const source=kind==='tower'?tower:kind==='minion'?{...enemy,hero:null,kind}:enemy
    g.hurt(source,p,1,false,true)
    const canceled=['hero','tower'].includes(kind)
    assert.equal(pulseVisible(fx,new Set()),!canceled)
    const hp=p.hp
    finish()
    assert.equal(p.hp,hp+(canceled?0:900))
    assert.equal(p.mana,canceled?16:80)
  }
})

test('dying ends the roaming grant and invalidates queued healing',()=>{
  const {g,p,a,enemy,finish}=lane()
  gem(p);g.collectDew()
  g.hurt(enemy,a,10000,false,true)
  assert.equal(a.hp,0)
  a.hp=1
  finish()
  assert.equal(a.hp,1)
  assert.equal(a.sharedDewUntil,0)
})

test('a safe injured bot detours for nearby Dew and holds Recovery until the pulses end',()=>{
  const {g,p,d,a}=lane()
  p.hp=p.max;p.mana=p.maxMana
  Object.assign(a,{x:d.x+1.6,y:d.y+1.6,hp:a.max*.5,mana:a.maxMana,nextShop:100})
  let goal
  g.walkTo=(_,target)=>{goal=target}
  g.bot(a,.03)
  assert.equal(goal,d)
  assert.equal(a.recoveryReady,0)
  Object.assign(a,{x:d.x,y:d.y})
  g.collectDew()
  g.bot(a,.03)
  assert.equal(a.recoveryReady,0)
  g.time=66;g.bot(a,.03)
  assert.ok(a.recoveryReady>66)
})
