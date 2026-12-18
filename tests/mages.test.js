import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function duel(id){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50,level:4,points:3})
  g.autoUpgrade(p)
  Object.assign(e,{x:56,y:50,stun:10})
  return {g,p,e}
}

test('Daji charms, caps three magic debuffs and applies five hearts with repeat falloff',()=>{
  const {g,p,e}=duel(109)
  e.stun=0
  assert.ok(g.cast(p,1))
  assert.equal(e.stun,1.5)
  assert.equal(e.stacksMagic,1)
  const before=e.hp
  assert.ok(g.cast(p,2))
  for(let i=0;i<16;i++)g.tick(1/30)
  assert.equal(e.stacksMagic,3)
  const damage=(p.atk+13*p.level)*1.9*(1.06+.5*(1.12+3*1.18))
  assert.ok(Math.abs(before-e.hp-damage)<.001)
  g.time=4
  g.cast(p,0)
  assert.equal(e.stacksMagic,1)
})

test('Daji needs a nearby enemy for targeted abilities',()=>{
  const {g,p,e}=duel(109)
  e.x=90
  assert.equal(g.cast(p,1),false)
  assert.equal(g.cast(p,2),false)
  assert.equal(p.mana,p.maxMana)
})

test('fan hits twice and deals less damage to later targets on each pass',()=>{
  const {g,p,e}=duel(106),far=g.heroes.find(u=>u.team&&u.hero.id===142)
  Object.assign(far,{x:61,y:50,stun:10})
  g.cast(p,0,{x:1,y:0})
  const damage=e.max-e.hp
  assert.ok(Math.abs(far.max-far.hp-damage*.8)<.001)
  assert.equal(p.breeze,2)
  for(let i=0;i<14;i++)g.tick(1/30)
  assert.ok(Math.abs(e.max-e.hp-damage*1.8)<.001)
  assert.ok(Math.abs(far.max-far.hp-damage*1.8)<.001)
})

test('meteor storm prioritizes heroes and caps hits per enemy at four',()=>{
  const {g,p,e}=duel(106)
  const minion=g.add(1,'minion',{x:51,y:50},5000,50,3)
  minion.stun=10
  g.cast(p,2)
  for(let i=0;i<55;i++)g.tick(1/30)
  assert.equal(minion.hp,minion.max)
  const afterFour=e.hp
  assert.ok(afterFour<e.max)
  for(let i=0;i<120;i++)g.tick(1/30)
  assert.equal(e.hp,afterFour)
  assert.ok(minion.hp<minion.max)
})

test('Angela passes through a wave, stops at the first hero and reduces repeat damage',()=>{
  const {g,p,e}=duel(142)
  const wave=g.add(1,'minion',{x:55,y:50},4000,10,2)
  const behind=g.add(1,'minion',{x:61,y:50},4000,10,2)
  p.level=1;p.ranks[0]=1
  assert.ok(g.cast(p,0))
  for(const job of g.queue.splice(0))job.fn()
  assert.equal(wave.hp,4000-(280+4*84+10*10))
  assert.equal(behind.hp,4000)
  assert.equal(e.burning,5)
  assert.equal(p.blaze,10)
  assert.equal(p.blazeUntil,3)
  e.common='cleanse'
  assert.ok(g.useCommon(e))
  assert.equal(e.burningUntil,0)
  assert.equal(p.blaze,10)
})

test('Angela gains no stacks on a blocked cast and expired stacks reset',()=>{
  const {g,p,e}=duel(142)
  e.shroud=1
  assert.ok(g.cast(p,0))
  for(const job of g.queue.splice(0))job.fn()
  assert.ok(!p.blaze)
  assert.ok(!e.burning)
  Object.assign(p,{blaze:10,blazeUntil:2})
  Object.assign(e,{burning:10,burningUntil:2})
  g.time=6
  assert.ok(g.cast(p,0))
  for(const job of g.queue.splice(0))job.fn()
  assert.equal(p.blaze,5)
  assert.equal(e.burning,5)
})
