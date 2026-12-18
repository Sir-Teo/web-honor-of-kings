import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {organizeRiver,riverOrder,riverTarget,riverPing} from '../web/river-team.js'
import {sendSignal} from '../web/signals.js'

function setup(){
  const g=new Match(heroes[0]),p=g.player,b=g.bosses[0]
  const allies=g.heroes.filter(u=>u.team===0&&u!==p)
  const j=allies.find(u=>u.hero.lane==='Jungle')
  const [a,c,d]=allies.filter(u=>u!==j)
  g.time=260
  b.hp=b.max
  for(const [i,u] of [j,a,c,d].entries())Object.assign(u,{x:b.x+4+i,y:b.y})
  j.camp=b
  return {g,b,p,j,a,c,d,e:g.heroes[5]}
}

test('Two helpers follow a jungler, even when the boss changes aggro, until a player call',()=>{
  const {g,b,j}=setup()
  organizeRiver(g)
  const team=g.riverTeams[0]
  assert.equal(team.leader,j)
  assert.equal(team.responders.size,2)
  assert.equal(riverOrder(g,j),null)
  assert.match(riverPing(g).label,/Attack Overlord/)
  const [u]=team.responders.keys()
  b.aggro=u
  g.time++
  organizeRiver(g)
  assert.equal(g.riverTeams[0].leader,j)
  assert.equal(riverTarget(g,u,riverOrder(g,u)),b)
  assert.ok(sendSignal(g,'retreat',b))
  assert.equal(riverOrder(g,u),null)
  assert.equal(riverPing(g),undefined)
})

test('The player can initiate a rally without a jungler, but lane defense and survival take priority',()=>{
  const {g,b,j,p,a,c,d}=setup()
  j.camp=null;j.hp=1
  a.recall=g.time+3
  const tower=g.defenses.find(v=>v.team===0&&v.lane===c.lane&&v.tier===3)
  Object.assign(c,tower.lane===1?{x:40,y:43}:{x:b.x+4,y:b.y})
  Object.assign(tower,{x:c.x,y:c.y,underAttackUntil:g.time+2})
  d.lane=(c.lane+1)%3
  Object.assign(p,{x:b.x-5,y:b.y})
  g.hurt(p,b,200)
  organizeRiver(g)
  assert.equal(g.riverTeams[0].leader,p)
  assert.deepEqual([...g.riverTeams[0].responders.keys()],[d])
  assert.equal(riverPing(g),undefined)
  b.life++
  assert.equal(riverOrder(g,d),null)
})

test('Helpers protect the pit against visible enemies and finish low bosses without chasing',()=>{
  const {g,b,e}=setup()
  organizeRiver(g)
  const [u]=g.riverTeams[0].responders.keys(),call=riverOrder(g,u)
  Object.assign(e,{x:b.x+3,y:b.y})
  assert.equal(riverTarget(g,u,call),e)
  e.hiddenUntil=g.time+1
  assert.equal(riverTarget(g,u,call),b)
  e.hiddenUntil=0
  b.hp=b.max*.12
  assert.equal(riverTarget(g,u,call),b)
  b.hp=0
  assert.equal(riverOrder(g,u),null)
  assert.equal(riverPing(g),undefined)
})

test('Direct attack calls retain Smite execution with Primal Bond',()=>{
  const {g,b,j,a,c,d}=setup()
  for(const u of [a,c,d])u.hp=0
  j.primalUntil=g.time+10
  b.hp=590
  assert.ok(sendSignal(g,'auto',b))
  g.bot(j,1/30)
  assert.equal(b.hp,0)
  assert.ok(j.commonReady>g.time)
  assert.equal(g.vanguards[0],2)
})

test('A distant helper paths to the rally and lands hits while the jungler leads',()=>{
  const {g,b,a,c,d}=setup()
  c.hp=d.hp=1
  Object.assign(a,{x:46,y:46})
  const start=Math.hypot(a.x-b.x,a.y-b.y)
  assert.ok(start>14)
  g.wave=Infinity
  const bot=g.bot.bind(g)
  g.bot=(u,dt)=>{if(u===a)bot(a,dt)}
  for(let n=0;n<300&&b.hp===b.max;n++)g.tick(1/30)
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<start)
  assert.ok(b.hp<b.max)
})

test('An enemy fighting in fog does not trigger a rally without vision',()=>{
  const {g,b,j,e}=setup()
  j.camp=null
  for(const u of g.heroes.filter(h=>!h.team))Object.assign(u,u.spawn)
  b.aggro=e
  Object.assign(e,b.spawn)
  organizeRiver(g)
  assert.equal(g.riverTeams[0],null)
  g.scout(g.player,b,4,1)
  g.time+=.6
  organizeRiver(g)
  assert.equal(g.riverTeams[0].objective,b)
  g.time++
  organizeRiver(g)
  assert.equal(g.riverTeams[0],null)
})
