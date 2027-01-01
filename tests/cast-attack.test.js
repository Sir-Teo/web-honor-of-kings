import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {bindAttackHints} from '../web/attack-hints.js'
import {attackTiming} from '../web/attack-timing.js'
import {attackRate,skillRecoveryStart} from '../web/attack-speed.js'
import {attackScene} from '../web/attack-landing.js'
import {requestSkill} from '../web/skill-buffer.js'
import {barAction} from '../web/bar-picker.js'
import {rangePose} from '../web/attack-range.js'
import {precisionHint} from '../web/precision.js'

const button=()=>({dataset:{},style:{setProperty(){}},classList:{toggle(){}}})

function setup(id=174,x=55){
  const g=new Match(heroes.find(h=>h.id===id),{advanced:true,tapHealthBars:true,autoAttack:false})
  const u=g.player,e=g.heroes[5],other=g.heroes[6]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.sample=()=>false
  Object.assign(u,{x:50,y:50,ranks:[6,6,3]})
  Object.assign(e,{x,y:50,max:20000,hp:20000,revealed:5})
  const step=n=>{while(n-->0)g.tick(1/30)}
  const cast=slot=>assert.ok(g.cast(u,slot,{x:1,y:0}))
  function tap(target=e,mode='basic'){
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:mode,tapReleased:true,hover:target})
    step(1)
    Object.assign(g.input,{attack:false,attackMode:null,hover:null})
  }
  return {g,u,e,other,step,cast,tap}
}

test('Vaulting Shot uses the return point for the next target and the post-landing attack speed',()=>{
  for(const source of ['button','portrait','bar']){
    const {g,u,e,other,step,cast,tap}=setup(174,57.5)
    Object.assign(other,{x:42,y:50,hp:20000,max:20000,revealed:5})
    cast(2)
    e.x=60
    const vault=u.vault,bolts=vault.bolts
    step(19)
    assert.ok(vault.impact&&u.x>54)
    assert.ok(e.x-u.x<u.range&&u.x-other.x>u.range)
    assert.ok(!g.canTapAttack(e))
    assert.ok(g.canTapAttack(other))
    assert.match(barAction(g,e,false).text,/Out of range/)
    g.input.precision={target:other}
    assert.match(precisionHint(g),/Release to queue/)
    assert.deepEqual(rangePose(g).origin,{x:50,y:50})
    g.input.precision=null
    const projected=attackScene(g).player
    const rate=attackRate(projected,.8)
    assert.ok(rate>attackRate(u,.8))
    assert.ok(!u.vaultSpeed&&u.vault===vault)
    if(source==='button')tap(other)
    else{
      assert.ok(g.tapHero(other,source))
      step(1)
    }
    assert.equal(g.input.bufferedAttack?.target,other)
    g.input.hover=e
    step(3)
    assert.equal(u.attackAt,undefined)
    assert.equal(attackTiming(g).phase,'queued')
    step(1)
    assert.equal(u.attackAt,.8)
    assert.equal(u.lastStrike.target,other)
    assert.equal(u.x,50)
    assert.equal(attackRate(u,g.time),rate)
    assert.equal(vault.fired,bolts)
    assert.equal(vault.bolts,bolts)
    step(30)
    assert.ok(other.hp<other.max&&e.hp<e.max)
    assert.equal(u.attackAt,.8)
  }
})

test('a locked vault victim outside return range cannot take a tap or redirect it',()=>{
  const {g,u,e,other,step,cast,tap}=setup(174,57.5)
  cast(2)
  e.x=60
  step(19)
  Object.assign(other,{x:53,y:50,hp:5000,max:5000})
  assert.ok(g.lockHero(e))
  tap()
  assert.ok(!g.input.bufferedAttack)
  step(5)
  assert.equal(g.lockedTarget(),e)
  assert.equal(u.attackAt,undefined)
})

test('skill recovery accepts the first lit attack tap and never advances the release',()=>{
  // Recovery ticks include the fractional release frames from the skill tables.
  for(const [id,slot,ticks] of [
    [174,0,23],[174,2,24],[118,0,8],[118,2,8],[537,1,15],[537,2,54],
    [109,1,11],[142,1,9],[114,1,12],[169,1,18],[105,0,18],[538,1,17]
  ])for(const source of ['button','bar']){
    const key=[id,slot,source].join('/')
    const {g,u,e,step,cast,tap}=setup(id,id===114?52:55)
    cast(slot)
    assert.equal(skillRecoveryStart(u,g.time),0,key)
    const open=Math.ceil((u.busy-.15)*30-1e-8)-1
    step(open-1)
    assert.equal(g.canTapAttack(e),false,key)
    assert.notEqual(attackTiming(g)?.phase,'tap',key)
    step(1)
    assert.equal(g.canTapAttack(e),true,key)
    assert.equal(attackTiming(g)?.phase,'tap',key)
    assert.equal(attackTiming(g).fraction,undefined)
    if(source==='button')tap()
    else{
      assert.ok(g.tapHero(e,source),key)
      step(1)
    }
    assert.equal(g.input.bufferedAttack?.target,e,key)
    assert.equal(attackTiming(g)?.phase,'queued',key)
    step(ticks-open-2)
    assert.equal(u.attackAt,undefined,key)
    step(1)
    assert.equal(u.attackAt,ticks/30,key)
    assert.equal(u.lastStrike.target,e,key)
    assert.equal(skillRecoveryStart(u,g.time),undefined,key)
  }
})

test('Ying can queue a directional Peacemaker during the last ticks of each skill',()=>{
  for(const [slot,ticks] of [[0,12],[1,17],[2,42]]){
    const {g,u,step,cast,tap}=setup(538,90)
    cast(slot)
    const open=Math.ceil((u.busy-.15)*30-1e-8)-1
    step(open)
    tap(null)
    assert.equal(attackTiming(g)?.description,'Peacemaker queued')
    step(ticks-open-2)
    assert.equal(u.attackAt,undefined)
    step(1)
    assert.equal(u.attackAt,ticks/30)
    assert.ok(u.shield>0)
    assert.equal(u.lastStrike,null)
    assert.equal(u.stacks,0)
  }
})

test('both input orders retain an instant buff and attack through the same cast',()=>{
  for(const [id,slot,ticks] of [[174,2,24],[174,0,23],[118,0,8]])for(const first of ['buff','attack']){
    const {g,u,e,step,cast}=setup(id)
    cast(slot)
    step(ticks-5)
    const original=u.castMotion
    if(first==='buff')assert.ok(requestSkill(g,1))
    assert.ok(g.tapPortrait(e))
    if(first==='attack')assert.ok(requestSkill(g,1))
    assert.ok(g.input.bufferedSkill)
    assert.equal(attackTiming(g)?.phase,'queued')
    step(4)
    assert.equal(g.input.bufferedAttack?.target,e)
    assert.equal(u.castMotion,original)
    assert.equal(u.attackAt,undefined)
    step(1)
    assert.equal(u.attackAt,ticks/30)
    assert.equal(u.lastStrike.target,e)
    assert.ok(!g.input.bufferedSkill&&!g.input.bufferedAttack)
    assert.ok(u.cd[1]>g.time,[id,slot,first].join('/'))
    if(id===174)assert.ok(u.winds>g.time&&u.action==='Atk4'&&!u.nextBolt)
  }
})

test('an interruption, new directed skill, lost life or lost vision cancels a draw reservation',()=>{
  for(const reason of ['stun','skill','life','hidden','stop']){
    const {g,u,e,other,step,cast,tap}=setup()
    cast(0)
    step(18)
    tap()
    assert.equal(g.input.bufferedAttack?.target,e)
    if(reason==='stun')u.stun=1
    if(reason==='skill')assert.ok(requestSkill(g,2))
    if(reason==='life')e.life++
    if(reason==='hidden')Object.assign(e,{revealed:0,hiddenUntil:2})
    if(reason==='stop')g.stopAttacks()
    Object.assign(other,{x:52,y:50})
    step(1)
    assert.ok(!g.input.bufferedAttack,reason)
    e.hiddenUntil=0
    step(8)
    assert.equal(u.attackAt,undefined,reason)
    if(reason==='skill')assert.ok(u.vault)
  }
})

test('Winds can replace a recovered Oak pose without replacing a live attack',()=>{
  const {g,u,e,step,cast}=setup()
  u.bonus.speed=80
  cast(0)
  step(24)
  assert.ok(u.castMotion?.action==='Spell1'&&g.time>u.busy)
  cast(1)
  assert.equal(u.castMotion.action,'Spell2')
  g.attack(u,e)
  assert.equal(u.attackAt,g.time)
  assert.equal(u.action,'Atk4')
})

test('a returning archer can see the exact last-hit reward from queued Winds without spending it',()=>{
  const {g,u,step,cast,tap}=setup(174,57.5)
  cast(2)
  step(19)
  const m=g.add(1,'minion',{x:45,y:50},u.atk+10,0,1)
  m.reward={gold:49,xp:40}
  const minion=button()
  const draw=bindAttackHints(g,{minion,tower:button()},null,()=>{})
  const guide=()=>draw(0,0,new Map()).lastHit
  assert.ok(!guide())
  assert.ok(requestSkill(g,1))
  assert.equal(guide()?.unit,m)
  assert.equal(guide().gold,73)
  assert.equal(minion.dataset.lastHit,'Last hit ready · 73 gold')
  assert.ok(!u.winds&&!u.nextBolt)
  tap(m,'minion')
  assert.equal(attackTiming(g)?.owner,'minion')
  step(4)
  assert.equal(u.lastStrike.target,m)
  assert.equal(u.action,'Atk4')
  const before=u.gold
  step(20)
  assert.equal(m.hp,0)
  assert.equal(Math.floor(u.gold-before),73)
})

test('a projected last hit counts nearby allies and gives the player the finishing bonus only once',()=>{
  for(const [id,slot,ticks,x] of [[117,0,8,56],[193,1,18,57.8],[537,0,6,60],[174,2,24,45]]){
    const {g,u,step,cast}=setup(id,id===174?57.5:60)
    cast(slot)
    step(ticks-5)
    const m=g.add(1,'minion',{x,y:50},1,0,1)
    m.reward={gold:49,xp:40}
    const draw=bindAttackHints(g,{minion:button(),tower:button()},null,()=>{})
    const reward=()=>draw(1,0,new Map()).lastHit?.gold
    assert.equal(reward(),73,id)
    Object.assign(g.heroes[1],{x:m.x,y:m.y,roam:null,jungle:null})
    assert.equal(reward(),Math.floor(49*1.3),id)
    assert.ok(!g.heroes.includes(attackScene(g).player))
    assert.ok(g.heroes.includes(u))
  }
})
