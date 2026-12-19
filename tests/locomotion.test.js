import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open,travel} from '../web/nav.js'
import {flee} from '../web/garuda.js'
import {glideAction,groundRun,runSeconds,walkGround} from '../web/locomotion.js'

const east={x:1,y:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} vs ${b}`)

test('stride follows walking speed across slows, haste and frame rates',()=>{
  for(const steps of [1,6,12]){
    const g=new Match(heroes[0]),u=g.player
    for(const [status,rate] of [[{},1],[{slow:2},.55],[{slow:0,sprintUntil:2,lastFight:-10},1.5]]){
      Object.assign(u,status)
      const start=runSeconds(u)
      for(let i=0;i<steps;i++)g.walk(u,east,.1/steps)
      near(runSeconds(u)-start,.1*rate)
    }
    u.speed+=1
    u.sprintUntil=0
    const start=runSeconds(u)
    g.walk(u,east,.1)
    near(runSeconds(u)-start,.1*u.speed*50/u.hero.move)
  }
})

test('sliding tracks the wall and stops at contact without rotating skill aim',()=>{
  const u=new Match(heroes[0]).player
  travel(u,east,100)
  assert.ok(open(u.x,u.y))
  while(open(u.x+.01,u.y))walkGround(u,east,.01)
  const start=runSeconds(u)
  walkGround(u,east,.01)
  assert.equal(u.moving,false)
  near(runSeconds(u),start)
  const face=u.face={x:.8,y:.6},x=u.x
  walkGround(u,face,.02)
  near(u.x,x)
  assert.equal(u.moving,true)
  near(u.runYaw,0)
  assert.equal(u.face,face)
  near(runSeconds(u)-start,.012/u.speed)
})

test('fear advances the cycle while relocation and knockback leave it alone',()=>{
  const u=new Match(heroes[0]).player
  Object.assign(u,{fearUntil:1,fleeDir:east})
  flee(u,0,.1)
  travel(u,east,1)
  u.x+=40
  near(runSeconds(u),.1)
})

test('only grounded runs including charge and armor use distance',()=>{
  for(const hero of heroes){
    const u={hero}
    assert.equal(groundRun(u,'Run'),![110,118,184].includes(hero.id))
    assert.equal(groundRun(u,'Spell1_Run'),hero.id===166)
    assert.equal(groundRun(u,'Run',true),false)
    for(const a of ['Run1_01','Spell2_Run01','Atk1','Idle','Dead'])assert.equal(groundRun(u,a),false)
    if([105,193].includes(hero.id))assert.ok(groundRun(u,'Run_Suit'))
  }
})

test('Garuda can brake, reverse and cast before her movement transitions finish',()=>{
  const m={last:'Idle',since:0,clips:{Idle_Run:{rate:30,rows:Array(20)},Run_Stop:{rate:30,rows:Array(39)}}}
  assert.equal(glideAction(m,'Run',0),'Idle_Run')
  m.last='Idle_Run'
  assert.equal(glideAction(m,'Run',.6),'Idle_Run')
  assert.equal(glideAction(m,'Run',19/30),'Run')
  assert.equal(glideAction(m,'Idle',.1),'Run_Stop')
  m.last='Run_Stop'
  assert.equal(glideAction(m,'Idle',1),'Run_Stop')
  assert.equal(glideAction(m,'Idle',38/30),'Idle')
  assert.equal(glideAction(m,'Run',.1),'Idle_Run')
  for(const action of ['Spell1_Run','Atk1','Stun','Dead'])assert.equal(glideAction(m,action,.1),action)
})
