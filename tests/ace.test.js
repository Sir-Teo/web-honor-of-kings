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
  assert.equal(firstRespawn(g,team),407)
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
