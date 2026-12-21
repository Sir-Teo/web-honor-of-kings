import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {midOrder} from '../web/bot-mid.js'
import {rewardMinion} from '../web/farming.js'
import {lanes} from '../web/lane-routes.js'
import {riverArrival} from '../web/waves.js'
import {dist} from '../web/kits.js'

function fixture(team=0){
  const g=new Match(heroes[0],{arcana:{}},null,heroes.slice())
  g.time=32
  g.wave=43
  const find=(lane,side=team)=>g.heroes.find(h=>h.team===side&&h.hero.lane===lane)
  const u=find('Mid Lane'),ally=find('Farm Lane'),enemy=find('Farm Lane',1-team)
  Object.assign(u,{x:50,y:50,step:4})
  Object.assign(enemy,{x:73,y:73,exposed:60})
  Object.assign(ally,{x:72,y:73})
  const clear=()=>rewardMinion(g,u,{x:51,y:50,lane:1,kind:'minion',team:1-team})
  return {g,u,ally,enemy,clear}
}

for(const team of [0,1])test('Mid leaves after a local clear and budgets the return for team '+team,()=>{
  const {g,u,clear,enemy}=fixture(team)
  assert.equal(midOrder(g,u),undefined)
  clear()
  const d=dist(u,enemy)
  g.bot(u,1/30)
  assert.ok(dist(u,enemy)<d)
  assert.equal(u.midTrip.enemy,enemy)
  assert.equal(u.midTrip.until,riverArrival(1-team,1,43))
  Object.assign(u,{x:70,y:70})
  assert.equal(midOrder(g,u).target,enemy)
  g.time=u.midTrip.until-4
  g.wave=76
  u.midTrip.last=g.time
  assert.equal(midOrder(g,u).goal,lanes[1][4])
  Object.assign(u,{x:50,y:50})
  assert.equal(midOrder(g,u),undefined)
  assert.equal(u.midTrip,null)
})

test('an incoming mid wave, tower defense, nearby duel or unreachable fight preempts departure',()=>{
  for(const block of [
    ({g})=>Object.assign(g.add(1,'minion',{x:53,y:50},500,10,1),{lane:1}),
    ({g})=>g.defenses.find(t=>!t.team&&t.lane===1).underAttackUntil=34,
    ({g})=>Object.assign(g.heroes.find(h=>h.team&&h.lane===1),{x:54,y:50,exposed:50}),
    ({g})=>{g.time=48;g.wave=76},
    ({u})=>{u.hp=u.max*.4},
    ({g})=>{g.practice=true},
    ({g,enemy,ally})=>{
      const {x,y}=g.defenses.find(t=>t.team&&t.lane===2&&t.tier===3)
      Object.assign(enemy,{x,y})
      Object.assign(ally,{x:x-5,y})
    }
  ]){
    const f=fixture()
    block(f)
    f.clear()
    assert.equal(midOrder(f.g,f.u),undefined,block.toString())
  }
  const {g,u,clear}=fixture(1)
  g.difficulty='Easy'
  clear()
  assert.equal(midOrder(g,u),undefined)
})

test('return on loss of sight or ally, and yield to team calls without chasing stale targets',()=>{
  for(const reason of ['vision','retreat','call','life']){
    const {g,u,ally,enemy,clear}=fixture()
    clear()
    assert.equal(midOrder(g,u).goal,enemy)
    Object.assign(u,{x:70,y:70})
    if(reason==='vision')enemy.hiddenUntil=50
    if(reason==='retreat')ally.retreat=true
    if(reason==='life')u.life++
    const order=midOrder(g,u,reason==='call')
    if(reason==='vision'||reason==='retreat'){
      assert.equal(order.target,undefined)
      assert.equal(order.goal,lanes[1][4])
    }else assert.equal(order,undefined)
    assert.equal(u.midFarmAt,null)
  }
})

test('a lone mid mage on cooldown backs out of a healthy duel while preserving focus and finish opportunities',()=>{
  for(const mode of ['alone','finish','ally','ready','focus']){
    const {g,u,ally}=fixture()
    g.time=105
    g.wave=109
    const v=g.heroes.find(h=>h.team===1&&h.hero.lane==='Mid Lane')
    Object.assign(v,{x:55,y:46,exposed:110})
    Object.assign(u,{ranks:[2,1,1],cd:[109,110,120],gold:0})
    if(mode==='finish')v.hp=v.max*.3
    if(mode==='ally')Object.assign(ally,{x:52,y:48})
    if(mode==='ready')u.cd[0]=100
    if(mode==='focus')g.focusCall={target:v,life:v.life,until:109}
    const before=dist(u,v)
    g.bot(u,1/30)
    if(mode==='alone'){
      assert.ok(dist(u,v)>before)
      assert.equal(g.shots.length,0)
    }else if(mode==='ready')assert.ok(u.cd[0]>105)
    else assert.equal(g.shots[0]?.v,v,mode)
  }
})

test('a low mid laner sees an approaching enemy past four minutes even while targeting a minion',()=>{
  const {g,u}=fixture()
  g.time=295
  g.wave=307
  const v=g.heroes.find(h=>h.team===1&&h.hero.lane==='Mid Lane')
  Object.assign(v,{x:58,y:42,exposed:300})
  Object.assign(u,{hp:u.max*.3,gold:0})
  const minion=g.add(1,'minion',{x:51,y:50},500,10,1)
  minion.lane=1
  assert.equal(g.target(u,14),minion)
  const before=dist(u,v)
  g.bot(u,1/30)
  assert.ok(u.regroupUntil>g.time)
  assert.ok(dist(u,v)>before)
})

test('a ranged duel at the edge of basic attack range delays a rotation until contact breaks',()=>{
  const {g,u,clear,enemy}=fixture()
  const rival=g.heroes.find(h=>h.team===1&&h.hero.lane==='Mid Lane')
  Object.assign(rival,{x:56.4,y:50,exposed:50})
  u.heroCombat=g.time
  clear()
  assert.equal(midOrder(g,u),undefined)
  g.time+=.6
  rival.hiddenUntil=g.time+2
  assert.equal(midOrder(g,u).goal,enemy)
})
