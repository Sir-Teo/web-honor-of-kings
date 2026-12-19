import {acePush} from '../web/structures.js'
import {sendSignal} from '../web/signals.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {bannerFeed} from '../web/objective-banners.js'
import {firstRespawn} from '../web/ace.js'
import {combatReport} from '../web/announcements.js'
import {snapshot,restoreReport} from '../web/history.js'

function fight(team=1){
  const g=new Match(heroes[0])
  g.time=400
  const victims=g.heroes.filter(u=>u.team===team)
  const attacker=g.heroes.find(u=>u.team!==team)
  const kill=u=>g.hurt(attacker,u,1e6)
  victims.slice(0,4).forEach(kill)
  return {g,victims,attacker,kill}
}

for(const team of [0,1])test('Ace preserves Penta Kill and expires when the first hero returns on team '+team,()=>{
  const {g,victims,kill}=fight(team)
  const next=bannerFeed(g)
  assert.equal(firstRespawn(g,team),0)
  assert.equal(next().title,'Quadra Kill')
  g.time++
  kill(victims[4])
  const event=next()
  assert.equal(event.title,'Penta Kill')
  assert.equal(event.aceTeam,team)
  assert.equal(firstRespawn(g,team),424.1)
  g.time+=1.7
  const view=next()
  assert.equal(view.event,event)
  assert.deepEqual(view.fallen,victims)
  assert.equal(next(),view)
  victims[0].hp=1
  assert.equal(next(),undefined)
  g.winner=1-team
  const saved=restoreReport(JSON.parse(JSON.stringify(snapshot(g,100))))
  assert.equal(saved.combatLog.filter(e=>e.aceTeam===team).length,1)
  assert.match(combatReport(saved,String),team?/Ace · Red team down/:/Ace · Blue team down/)
})

test('Sanctuary, staggered deaths and a living teammate prevent false Aces',()=>{
  for(const change of [{sanctuary:{}},{deadUntil:400},{hp:10}]){
    const {g,victims,kill}=fight()
    Object.assign(victims[1],change)
    kill(victims[4])
    assert.equal(g.combatLog.at(-1).aceTeam,undefined)
    assert.equal(firstRespawn(g,1),0)
  }
})

test('a neutral execution can finish an Ace without awarding a hero kill',()=>{
  const {g,victims}=fight()
  g.hurt(g.camps[0],victims[4],1e6)
  assert.equal(g.combatLog.at(-1).aceTeam,1)
  assert.equal(g.combatLog.at(-1).title,'Executed')
  assert.deepEqual(g.score,[4,0])
})

function siegeSetup(team){
  const {g,victims,kill}=fight(team)
  kill(victims[4])
  const u=g.heroes.find(h=>h.team!==team&&h!==g.player&&h.hero.lane==='Jungle')
  const d=g.defenses.find(t=>t.team===team&&t.tier===3&&t.lane===1)
  const wave=g.add(u.team,'minion',d,2000,100,2)
  Object.assign(u,{x:d.x+(team?-12:12),y:d.y+(team?12:-12)})
  return {g,u,d,wave,victims}
}
for(const team of [0,1])test('a jungler joins a covered lane push after an Ace against team '+team,()=>{
  const {g,u,d,wave,victims}=siegeSetup(team)
  u.camp=g.camps[0]
  assert.equal(acePush(g,u),d)
  const walks=[]
  g.walkTo=(bot,goal)=>walks.push(goal)
  g.bot(u,.05)
  assert.equal(walks[0],d)
  assert.equal(u.camp,null)
  wave.hp=0
  assert.equal(acePush(g,u),undefined)
  wave.hp=wave.max
  g.time=victims[0].deadUntil-.5
  assert.equal(acePush(g,u),undefined)
  victims[0].hp=1
  assert.equal(acePush(g,u),undefined)
})

test('a covered crystal takes priority only when exposed, and a threatened home base cancels the push',()=>{
  const {g,u}=siegeSetup(1)
  const base=g.bases[1]
  Object.assign(u,{x:base.x-6,y:base.y+6})
  g.add(0,'minion',base,2000,100,2)
  assert.notEqual(acePush(g,u),base)
  for(const tower of g.defenses)if(tower.team===1&&tower.lane===1)tower.hp=0
  assert.equal(acePush(g,u),base)
  g.bases[0].underAttackUntil=g.time+2
  assert.equal(acePush(g,u),undefined)
})

test('a retreat call overrides an Ace push',()=>{
  const {g,u,d}=siegeSetup(1)
  assert.equal(acePush(g,u),d)
  assert.ok(sendSignal(g,'retreat',u))
  const walks=[]
  g.walkTo=(bot,goal)=>walks.push(goal)
  g.bot(u,.05)
  assert.equal(walks[0].x,g.bases[0].x)
  assert.equal(walks[0].y,g.bases[0].y)
})

test('live junglers cross into tower range and damage the structure before defenders return',()=>{
  for(const team of [0,1]){
    const {g,u,d,wave}=siegeSetup(team)
    g.wave=Infinity
    Object.assign(wave,{lane:1,step:team?5:3,hp:5000,max:5000,atk:0})
    for(let i=0;i<120;i++)g.tick(.05)
    assert.ok(firstRespawn(g,team)>g.time)
    assert.ok(u.structureDamage>0&&d.hp<d.max)
    assert.equal(d.focus,wave)
  }
})
