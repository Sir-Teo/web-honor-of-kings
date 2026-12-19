import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {threatIcon} from '../web/health.js'

test('minion warning follows pursuit, committed attack, interruption and target changes',()=>{
  const g=new Match(heroes[0]),p=g.player
  Object.assign(p,{x:50,y:50})
  const m=g.add(1,'minion',{x:57,y:50},500,80,6)
  Object.assign(m,{skin:'archer1',lane:1,speed:5})
  const icon=()=>threatIcon(m,p,g.time)
  g.time=20
  g.bot(m,.01)
  assert.equal(icon(),'Battle_MinionHatred')
  m.x=54
  g.bot(m,.01)
  assert.equal(m.windup.v,p)
  assert.equal(icon(),'Battle_MinionHatred')
  m.stun=21
  assert.equal(icon(),undefined)
  g.tick(.01)
  assert.equal(m.windup,null)
  g.time=22
  const ally=g.add(0,'minion',{x:53,y:50},500,80,6)
  g.bot(m,.01)
  assert.equal(m.windup.v,ally)
  assert.equal(icon(),undefined)
  m.windup=null
  ally.hp=0
  g.bot(m,.01)
  assert.equal(icon(),'Battle_MinionHatred')
  p.life++
  assert.equal(icon(),undefined)
})

test('monster warning follows the actual strike victim before switching to the new attacker',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[0]
  g.time=40
  g.golem(c,0)
  Object.assign(p,c.spawn)
  c.aggro=p
  const icon=()=>threatIcon(c,p,g.time)
  g.golem(c,0)
  assert.equal(c.monsterStrike.v,p)
  c.aggro=g.heroes[1]
  assert.equal(icon(),'Battle_MonsterIcon')
  g.time=c.monsterStrike.at
  Object.assign(c.aggro,c.spawn)
  g.golem(c,0)
  assert.equal(icon(),undefined)
  c.aggro=p
  assert.equal(icon(),'Battle_MonsterIcon')
  c.returning=true
  assert.equal(icon(),undefined)
  Object.assign(g.falcon,{hp:100,aggro:p})
  assert.equal(threatIcon(g.falcon,p,g.time),undefined)
})
