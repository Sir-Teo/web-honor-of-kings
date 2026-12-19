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

function duel(team){
  const g=new Match(heroes[0])
  g.time=50
  const a=g.heroes[team*5],b=g.heroes[(1-team)*5]
  Object.assign(a,{x:50,y:50})
  Object.assign(b,{x:52,y:50})
  const guard=g.add(b.team,'minion',{x:55,y:50},500,80,6)
  Object.assign(guard,{skin:'archer'+b.team,lane:1,speed:5})
  const decoy=g.add(a.team,'minion',{x:54,y:50},500,80,6)
  return {g,a,b,guard,decoy}
}

for(const team of [0,1])test('team '+team+' basic attack draws nearby enemy minions, then farming resumes',()=>{
  const {g,a,b,guard,decoy}=duel(team)
  const far=g.add(b.team,'minion',{x:59,y:50},500,80,6)
  assert.equal(g.target(guard,8),decoy)
  g.hurt(a,b,30,true,false,false,'Skill')
  assert.ok(!guard.retaliation)
  g.attack(a,b)
  assert.ok(!far.retaliation&&!decoy.retaliation)
  g.bot(guard,0)
  assert.equal(guard.windup.v,a)
  assert.equal(!!threatIcon(guard,g.player,g.time),a===g.player)
  guard.windup=null
  g.time+=3
  g.bot(guard,0)
  assert.equal(guard.windup.v,decoy)
  assert.equal(threatIcon(guard,g.player,g.time),undefined)
})

test('retaliation drops on stealth, leaving range, death or a new life',()=>{
  for(const change of [{hiddenUntil:55},{x:41},{hp:0},{life:2}]){
    const {g,a,b,guard,decoy}=duel(0)
    g.attack(a,b)
    assert.equal(guard.retaliation.attacker,a)
    Object.assign(a,change)
    g.bot(guard,0)
    assert.equal(guard.retaliation,null)
    assert.equal(guard.windup.v,decoy)
  }
})

test('attacking a minion or attempting an attack on cooldown leaves the wave alone',()=>{
  const {g,a,b,guard}=duel(0)
  g.attack(a,guard)
  g.attack(a,b)
  assert.ok(!guard.retaliation)
})
