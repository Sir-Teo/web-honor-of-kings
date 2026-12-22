import {test} from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {attackRate} from '../web/attack-speed.js'
import {yuTier} from '../web/consort-yu.js'
import {clearSlows} from '../web/traits.js'
import {purchase,indexOf} from '../web/equipment.js'

function duel(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:53,y:50,max:10000,hp:10000,shield:0})
  return {g,u,e}
}
const near=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-8,actual+' vs '+want)

test('all heroes respect Chill and the stronger of two armor debuffs, including bespoke attacks',()=>{
  for(const {id} of heroes){
    const {g,u,e}=duel(id)
    Object.assign(u,{coldUntil:3,coldAttack:.2,shockUntil:3,frostEnd:2,frostRate:.25})
    const period=id===169?.95:id===152?.8:1
    const base=period/u.interval+(id===174?.125:0)
    const rate=1+(base-1-.2-.25)/2
    near(attackRate(u,0),rate)
    g.attack(u,e)
    // Devara accelerates the punch when the victim is within 3 units.
    near(u.next,period/rate*(id===537?.7:1))
    near(attackRate(u,1),1+(base-1-.2-.125)/2)
    near(attackRate(u,3),base)
  }
})

test('Hou Yi combines Agility and all three stacks and locks his volley rate at windup',()=>{
  const {g,u,e}=duel(169)
  Object.assign(u,{chastise:3,chastiseUntil:3,multi:5,auraSpeed:20,stormStrike:3,coldUntil:2,coldAttack:.4})
  g.attack(u,e)
  const factor=1.1+.06+.2+.2-.4
  near(u.next,.95/factor)
  assert.equal(g.shots[0].enhanced,true)
  const at=g.shots[0].launch.at
  near(at,.2/factor)
  clearSlows(u)
  u.auraSpeed=0
  assert.equal(g.shots[0].launch.at,at)
  near(u.next,.95/factor)
  near(attackRate(u,0),1.36)
})

test('a slowing hit drops Consort Yu below a charge and bolt threshold, with a one-bolt floor',()=>{
  const {g,u}=duel(174)
  u.auraSpeed=20
  assert.equal(yuTier(u,0),1)
  Object.assign(u,{coldUntil:3,coldAttack:.4,frostEnd:2,frostRate:.5})
  assert.equal(yuTier(u,0),0)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  assert.equal(u.oak.release,.66)
  const {g:match,u:yu}=duel(174)
  Object.assign(yu,{coldUntil:3,coldAttack:.4,frostEnd:2,frostRate:.5})
  assert.ok(match.cast(yu,2))
  assert.equal(yu.vault.bolts,1)
})

test('Spear Will converts half the attack rate change and snapshots all four contacts together',()=>{
  const {g,u,e}=duel(538)
  Object.assign(u,{stacks:1,willUntil:5,auraSpeed:20,stormStrike:3,coldUntil:3,coldAttack:.4})
  const rate=1+(.05+.2+.2-.4)/2
  g.attack(u,e)
  near(u.next,1/rate)
  near(u.busy,.68/rate)
  clearSlows(u)
  u.stormStrike=0
  u.auraSpeed=0
  assert.equal(u.stacks,0)
  assert.equal(g.queue.length,4)
  g.queue.forEach((job,j)=>near(job.at,.17*j/rate))
  g.tick(.17/rate-.001)
  const first=e.max-e.hp
  assert.ok(first>0)
  g.tick(.002)
  near(e.max-e.hp,2*first)
})

test('a fast equipment build can start its next basic attack without waiting for a fixed half second',()=>{
  const {g,u,e}=duel(166)
  u.gold=20000
  for(let i=0;i<4;i++)assert.ok(purchase(u,indexOf(1136)))
  g.attack(u,e)
  assert.ok(u.next<.5)
  near(u.busy,u.next/2)
  assert.ok(g.shots[0].meleeAt<u.next)
  g.time=u.next
  g.attack(u,e)
  assert.equal(u.swing,1)
})

test('the below-zero half penalty applies only to the deficit after bonuses',()=>{
  const {u}=duel(166)
  u.baseSpeed=0
  Object.assign(u,{coldUntil:5,coldAttack:.3})
  for(const [speed,rate] of [[0,.85],[10,.9],[30,1],[50,1.2],[210,2.8],[230,3],[260,3]]){
    u.bonus.speed=speed
    near(attackRate(u,0),rate)
  }
})

test('Battle Spirit stacks in percentage points and an attack lock survives a cleanse',()=>{
  const {g,u,e}=duel(105)
  Object.assign(u,{baseSpeed:0,spirit:100,shockUntil:3,auraSpeed:20})
  near(attackRate(u,0),1.35)
  g.attack(u,e)
  const at=g.shots[0].meleeAt
  clearSlows(u)
  near(u.next,1/1.35)
  near(g.shots[0].meleeAt,at)
  near(attackRate(u,0),1.5)
})

test('haste and slows scale every opening contact while preserving the APK sample and the next attack',()=>{
  for(const hero of heroes){
    const swing=(bonus,slow)=>{
      const {g,u,e}=duel(hero.id)
      g.sample=()=>false
      u.bonus.speed=bonus
      Object.assign(u,{coldUntil:2,coldAttack:slow})
      const rate=attackRate(u,0)
      g.attack(u,e)
      const {contact}=u.swingMotion
      assert.ok(contact>0&&contact<u.busy&&u.busy<u.next,hero.name)
      const recovery={105:.45,114:.35,117:.35,129:.35,153:.4,167:.38,193:.4,537:.4,538:.4}
      near(u.busy,(hero.range>4&&hero.id!==537?.35:recovery[hero.id]??.5)/rate)
      const next=u.next
      clearSlows(u)
      u.bonus.speed=0
      near(u.swingMotion.contact,contact)
      near(u.next,next)
      return {contact,rate}
    }
    const normal=swing(0,0),fast=swing(100,0),slow=swing(0,.4)
    assert.ok(slow.contact>normal.contact&&normal.contact>fast.contact,hero.name)
    near(normal.contact*normal.rate,fast.contact*fast.rate)
    near(normal.contact*normal.rate,slow.contact*slow.rate)
  }
})

test('continuous camp and lane attacks keep fractional intervals across 30 Hz steps',()=>{
  for(const camp of [true,false]){
    const {g,u}=duel(166)
    const a=camp?g.camps.find(c=>c.buff==='bear'):g.add(1,'minion',{x:52,y:50},4000,10,6)
    Object.assign(a,{hp:a.max,x:52,y:50,coldAttack:.2,coldUntil:100})
    if(!camp)Object.assign(a,{skin:'wizard1'})
    const interval=camp?1.875:1.25
    const starts=[]
    for(let i=0;i<=30*interval*20;i++){
      g.tickStart=g.time
      g.time=i/30
      g.attack(a,u)
      if(a.attackAt===g.time)starts.push(i)
    }
    assert.deepEqual(starts,Array.from({length:21},(_,i)=>Math.ceil(i*(interval*30))))
    near(a.next,21*interval)
  }
})

test('switching targets or waiting after a camp attack starts a fresh interval',()=>{
  for(const reset of ['target','idle','life']){
    const {g,u}=duel(166),a=g.camps.find(c=>c.buff==='bear')
    Object.assign(a,{hp:a.max,x:52,y:50,coldAttack:.2,coldUntil:100})
    g.attack(a,u)
    g.time=(reset==='idle'?58:57)/30
    g.tickStart=g.time-1/30
    if(reset==='life')u.life++
    g.attack(a,reset==='target'?g.heroes[1]:u)
    near(a.next,g.time+1.875)
  }
})

test('both Luban gun poses release at the action time adjusted for the initial attack rate',()=>{
  for(const boost of [0,40,200]){
    const {g,u,e}=duel(112)
    u.auraSpeed=boost
    for(let i=1;i<=2;i++){
      const rate=attackRate(u,g.time)
      g.attack(u,e)
      assert.equal(u.action,'Atk'+i)
      const shot=g.shots.find(s=>s.u===u&&s.launch)
      assert.equal(shot.launch.origin[0],6)
      near(shot.launch.at-g.time,.2/rate)
      g.tick(.2/rate-.001)
      assert.ok(shot.launch)
      g.tick(.002)
      assert.equal(shot.launch,null)
      g.time=u.next
    }
  }
})

test('all three of Consort Yu’s ordinary shots hold movement through the hero release',()=>{
  for(const boost of [0,40,200]){
    const {g,u,e}=duel(174)
    g.sample=()=>false
    u.auraSpeed=boost
    for(let n=1;n<=3;n++){
      const delay=.1/attackRate(u,g.time)
      g.attack(u,e)
      assert.equal(u.action,'Atk'+n)
      const shot=g.shots.find(s=>s.u===u&&s.launch)
      near(shot.launch.at-g.time,delay)
      const x=u.x
      g.input.move={x:1,y:0}
      g.tick(delay-.001)
      near(u.x,x)
      assert.ok(shot.launch)
      g.tick(.002)
      assert.equal(shot.launch,null)
      near(u.x,x+.001*g.walkSpeed(u,u.face))
      g.input.move={x:0,y:0}
      g.tick(u.next-g.time)
    }
  }
})
