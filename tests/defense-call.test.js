import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {structureReport} from '../web/match-ui.js'
import {defenseTeam,defenseReply,defenseStatus,heroReply,objectiveReply,sendSignal,trackCall} from '../web/signals.js'

function setup(){
  const g=new Match(heroes[0]),[p,a,b,c,d]=g.heroes
  g.time=60
  g.wave=Infinity
  const tower=g.defenses.find(v=>!v.team&&v.lane===1&&v.tier===3)
  for(const [u,gap] of [[a,2],[b,5],[c,8],[d,10]]){
    const offset=(tower.range+gap)*Math.SQRT1_2
    Object.assign(u,{x:tower.x-offset,y:tower.y+offset,speed:4})
  }
  return {g,p,a,b,c,d,tower}
}

test('tower estimates follow the player, nearby allies, XP bonus and next exposed tier',()=>{
  const {g,p,a}=setup()
  const front=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
  const rewards=()=>[...structureReport(g).matchAll(/class="structureReward">([^<]+)/g)].map(m=>m[1])
  assert.deepEqual(rewards(),Array(3).fill('50g · 120 XP'))
  Object.assign(p,{x:front.x,y:front.y})
  assert.equal(rewards()[1],'75g · 144 XP')
  Object.assign(a,{x:p.x,y:p.y,level:2})
  assert.equal(rewards()[1],'62g · 145.2 XP')
  p.hp=0
  assert.equal(rewards()[1],'50g · 132 XP')
  front.hp=0
  assert.equal(rewards()[1],'65g · 176 XP')
  p.level=15
  assert.equal(rewards()[1],'65g')
})

test('the defense reply and held portrait use the same arrival zone and different lifetimes',()=>{
  const {g,a,b,c,tower}=setup()
  assert.ok(sendSignal(g,'objective',tower))
  const call=g.call
  assert.deepEqual(defenseReply(g),{text:a.hero.name+' ~1s · '+b.hero.name+' ~2s',parts:[a.hero.name+' ~1s',b.hero.name+' ~2s'],image:'assets/signal-gather.png'})
  assert.equal(heroReply(g),undefined)
  assert.equal(objectiveReply(g),undefined)
  assert.equal(defenseStatus(g,call,c),undefined)
  Object.assign(a,{x:tower.x,y:tower.y})
  assert.equal(defenseStatus(g,call,a),'nearby')
  assert.equal(defenseReply(g).text,a.hero.name+' nearby · '+b.hero.name+' ~2s')
  g.time+=3
  trackCall(g)
  assert.equal(defenseReply(g),undefined)
  assert.equal(defenseStatus(g,call,b),'~2s')
  // If somebody falls back after the initial reply, announce the new pair once.
  b.retreat=true
  trackCall(g)
  assert.equal(defenseStatus(g,call,b),undefined)
  assert.equal(defenseReply(g).text,a.hero.name+' nearby · '+c.hero.name+' ~2s')
  assert.equal(g.teamMessages.length,1)
  g.time=call.until
  assert.equal(defenseReply(g),undefined)
  assert.equal(defenseStatus(g,call,a),undefined)
})

test('a map call without defenders confirms the target and reports an empty assignment',()=>{
  const {g,a,b,c,d,tower}=setup()
  for(const u of [a,b,c,d])u.recall=g.time+6
  assert.ok(sendSignal(g,'auto',tower))
  assert.equal(g.message,'Defend Mid Lane outer tower')
  assert.equal(defenseReply(g).text,'No allies available')
  assert.equal(g.call.responders.size,0)
  for(const key of ['practice','botPlayer','replay']){
    g[key]=true
    assert.equal(defenseReply(g),undefined)
    g[key]=false
  }
  g.time+=3
  assert.equal(defenseReply(g),undefined)
})

test('a report leaves portrait assignments intact while a new order retires them',()=>{
  const {g,p,a,tower}=setup()
  assert.ok(sendSignal(g,'objective',tower))
  const call=g.call
  g.time++
  assert.ok(sendSignal(g,'missing',p))
  assert.equal(defenseReply(g),undefined)
  assert.equal(defenseStatus(g,call,a),'~1s')
  g.time++
  assert.ok(sendSignal(g,'gather',tower))
  assert.equal(defenseStatus(g,call,a),undefined)
  assert.equal(defenseStatus(g,g.call,a),undefined)
  assert.equal(defenseReply(g),undefined)
})

test('a lost tower, new structure life or new hero life cannot keep a stale defender label',()=>{
  for(const event of ['fall','rebuild','respawn','victory']){
    const {g,a,tower}=setup()
    sendSignal(g,'objective',tower)
    if(event==='fall')tower.hp=0
    if(event==='rebuild')tower.life++
    if(event==='respawn')a.life++
    if(event==='victory')g.winner=0
    assert.equal(defenseStatus(g,g.call,a),undefined)
    if(event==='respawn')assert.ok(!defenseReply(g).text.includes(a.hero.name))
    else{
      assert.equal(defenseReply(g),undefined)
      if(event==='victory')continue
      trackCall(g)
      assert.equal(g.call.until,g.time)
    }
  }
})

test('Objectives keeps the marked defense and current pair after the short reply fades',()=>{
  const {g,p,a,b,c,tower}=setup()
  assert.ok(sendSignal(g,'objective',tower))
  const html=()=>structureReport(g)
  const pair=()=>defenseTeam(g).map(({name})=>name)
  assert.deepEqual(pair(),[a.hero.name,b.hero.name])
  assert.match(html(),/Mid<\/th><td class="markedDefense">/)
  assert.equal(html().match(/markedDefense/g).length,1)
  assert.match(html(),/Defend Mid Lane outer tower · 7s left/)
  g.time++
  assert.ok(sendSignal(g,'missing',p))
  assert.equal(defenseReply(g),undefined)
  assert.match(html(),/Defend Mid Lane outer tower · 6s left/)
  g.time+=2
  Object.assign(a,{x:tower.x,y:tower.y})
  trackCall(g)
  assert.ok(html().includes(a.hero.name+' <b>nearby</b>'))
  assert.match(html(),/4s left/)
  b.retreat=true
  trackCall(g)
  assert.deepEqual(pair(),[a.hero.name,c.hero.name])
  assert.ok(!html().includes(b.hero.name+' <b>'))
  assert.equal(g.teamMessages.length,2)
  g.time=g.call.until
  assert.doesNotMatch(html(),/markedDefense|defenseTeam/)
})

test('the crystal assignment can be empty and never highlights an enemy or survives a replacement',()=>{
  const {g,a,b,c,d}=setup()
  for(const u of [a,b,c,d])u.recall=g.time+6
  assert.ok(sendSignal(g,'objective',g.bases[g.player.team]))
  const html=()=>structureReport(g)
  assert.match(html(),/Crystal<\/th><td class="markedDefense">/)
  assert.equal(html().match(/markedDefense/g).length,1)
  assert.match(html(),/Defend crystal · 7s left/)
  assert.match(html(),/No allies available/)
  for(const key of ['practice','replay','botPlayer']){
    g[key]=true
    assert.doesNotMatch(html(),/markedDefense|defenseTeam/)
    g[key]=false
  }
  g.time++
  const enemy=g.defenses.find(x=>x.team&&x.tier===3)
  assert.ok(sendSignal(g,'objective',enemy))
  assert.doesNotMatch(html(),/markedDefense|defenseTeam/)
})
