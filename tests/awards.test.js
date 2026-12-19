import test from 'node:test'
import assert from 'node:assert/strict'
import {matchAwards} from '../web/awards.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {snapshot,restoreReport} from '../web/history.js'

test('awards are final, compare each team separately and share a lead without awarding an all-team tie',()=>{
  const g=new Match(heroes[0])
  assert.equal(matchAwards(g),null)
  g.winner=0
  const [p,a,b,,,enemy]=g.heroes
  for(const u of g.heroes)u.gold=500
  p.damage=301.1;a.damage=301.7;b.damage=300
  enemy.damage=75
  p.kills=2;a.assists=3;b.taken=500;enemy.gold=600
  const result=matchAwards(g)
  const names=u=>result.get(u).badges.map(b=>b.key)
  assert.deepEqual(names(p),['kills','damage'])
  assert.deepEqual(names(a),['assists','damage'])
  assert.deepEqual(names(b),['taken'])
  assert.deepEqual(names(enemy),['damage','gold'])
  assert.equal(result.get(p).badges[1].shared,true)
  assert.equal(result.get(enemy).badges[0].shared,false)
})

test('tower last hits and highest announced chain agree after the match is saved',()=>{
  const g=new Match(heroes[0]),p=g.player
  for(const u of g.heroes.slice(5)){
    g.time++
    g.hurt(p,u,1e6)
  }
  for(const tower of g.defenses.filter(d=>d.team&&d.lane===1).reverse())g.hurt(p,tower,1e6)
  g.hurt(p,g.bases[1],1e6)
  const before=matchAwards(g).get(p)
  assert.deepEqual(before.milestones,[{key:'penta',label:'Penta Kill',at:5}])
  assert.equal(before.badges.find(a=>a.key==='towers').value,3)
  const report=restoreReport(JSON.parse(JSON.stringify(snapshot(g))))
  assert.deepEqual(matchAwards(report).get(report.player),before)
})

test('only credited hero calls count, and a Legendary can coexist with a chain',()=>{
  const g=new Match(heroes[0]),hero=g.player.hero
  g.winner=1
  for(const [at,title] of ['Triple Kill','Quadra Kill','Legendary','Legendary'].entries())
    g.combatLog.push({team:0,killer:hero,title,at})
  g.combatLog.push({team:0,title:'Executed',at:5})
  assert.deepEqual(matchAwards(g).get(g.player).milestones.map(m=>[m.key,m.at]),[['quadra',1],['legendary',2]])
})
