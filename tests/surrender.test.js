import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advanceVote,considerSurrender,propose,waitToVote} from '../web/surrender.js'
import {snapshot,restoreReport} from '../web/history.js'

test('a vote unlocks after six minutes and cannot be restarted mid-vote',()=>{
  const g=new Match(heroes[0])
  g.time=359.9
  assert.equal(waitToVote(g),1)
  assert.equal(propose(g),false)
  g.time=360
  assert.ok(propose(g))
  assert.equal(propose(g),false)
  assert.deepEqual(g.vote.ballots,[true])
})
test('bots count shared gold fractions before proposing surrender at a 25% deficit',()=>{
  const g=new Match(heroes[0])
  g.time=430
  for(const u of g.heroes)u.gold=u.team?4000:3000.8
  // Blue holds 15,004 against 20,000, four coins above the threshold.
  assert.equal(considerSurrender(g,0),false)
  g.player.gold-=4
  assert.equal(considerSurrender(g,0),true)
})
test('two refusals keep the match live and start a two minute wait',()=>{
  const g=new Match(heroes[0])
  g.time=360;propose(g)
  g.time=364;advanceVote(g)
  assert.deepEqual(g.vote.ballots,[true,false,false])
  assert.equal(g.winner,null)
  assert.equal(waitToVote(g),120)
  g.time=366;advanceVote(g)
  assert.equal(g.vote,null)
  assert.equal(propose(g),false)
  g.time=484
  assert.ok(propose(g))
})
test('four votes break the allied crystal without awarding a kill and survive history reload',()=>{
  const g=new Match(heroes[0])
  g.score=[1,16]
  g.time=360;propose(g)
  g.time=365.9;advanceVote(g)
  assert.equal(g.winner,null)
  assert.deepEqual(g.vote.ballots,[true,true,true])
  g.tick(.11)
  assert.equal(g.winner,1)
  assert.equal(g.bases[0].hp,0)
  assert.deepEqual(g.score,[1,16])
  const report=restoreReport(JSON.parse(JSON.stringify(snapshot(g))))
  assert.equal(report.objectives.at(-1).name,'Surrender')
  assert.equal(report.objectives.at(-1).by,'4 votes')
  assert.equal(propose(g),false)
})
test('a normal victory takes precedence over pending votes',()=>{
  const g=new Match(heroes[0])
  g.time=360;g.score=[0,16];propose(g)
  g.winner=0;g.time=369;advanceVote(g)
  assert.equal(g.winner,0)
  assert.ok(g.bases[0].hp)
})
