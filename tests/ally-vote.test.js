import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advanceVote,considerSurrender,propose,respond,pending,rally,waitToVote} from '../web/surrender.js'

function behind(settings={}){
  const g=new Match(heroes[0],settings)
  g.score=[2,18]
  g.time=420
  return g
}

test('the fifth allied defeat triggers one proposal, only after unlock and when behind',()=>{
  for(const [time,score,side,expected] of [[420,[2,18],0,true],[350,[2,18],0,false],[420,[28,0],0,false],[420,[2,18],1,false]]){
    const g=behind()
    g.time=time;g.score=score
    const enemy=g.heroes.find(h=>h.team!==side)
    for(const u of g.heroes.filter(h=>h.team===side)){
      assert.ok(!g.vote)
      g.hurt(enemy,u,1e6)
    }
    assert.equal(pending(g),expected)
    if(expected){
      assert.equal(considerSurrender(g,0),false)
      assert.equal(propose(g),false)
    }
  }
})

test('only the high-ground tower triggers a vote and the player can cast the fourth approval',()=>{
  const g=behind()
  const enemy=g.heroes.find(h=>h.team)
  for(const tier of [3,2,1]){
    const tower=g.defenses.find(u=>u.team===0&&u.tier===tier&&u.lane===1)
    assert.ok(!g.vote)
    g.hurt(enemy,tower,1e8)
    assert.equal(tower.hp,0)
  }
  assert.ok(pending(g))
  g.time+=6
  advanceVote(g)
  assert.deepEqual(g.vote.ballots,[true,true,true,false])
  assert.ok(respond(g,true))
  assert.equal(g.winner,1)
  assert.equal(g.bases[0].hp,0)
  assert.equal(g.objectives.at(-1).name,'Surrender')
  assert.equal(respond(g,true),false)
})

test('the human ballot cannot change the order or speed of bot replies',()=>{
  const g=behind()
  assert.ok(considerSurrender(g,0))
  assert.ok(respond(g,true))
  assert.equal(respond(g,false),false)
  g.time+=2
  advanceVote(g)
  assert.deepEqual(g.vote.ballots,[true,true,true])
  g.time+=2
  advanceVote(g)
  assert.equal(g.winner,1)
})

test('time runs for thirty seconds and silence still leaves the human in control',()=>{
  const g=behind()
  considerSurrender(g,0)
  g.time+=29.99
  advanceVote(g)
  assert.ok(pending(g))
  g.time=450
  assert.equal(respond(g,true),false)
  advanceVote(g)
  assert.equal(g.winner,null)
  assert.equal(g.vote.failedAt,450)
  assert.equal(waitToVote(g),120)
  assert.equal(rally(g),false)
  g.time+=2
  advanceVote(g)
  assert.equal(g.vote,null)
  assert.equal(considerSurrender(g,0),false)
})

test('a rally is a message, separate from the vote, with one cheer per proposal',()=>{
  const g=behind()
  assert.equal(rally(g),false)
  considerSurrender(g,0)
  assert.ok(rally(g))
  assert.ok(pending(g))
  assert.deepEqual(g.vote.ballots,[true])
  assert.equal(g.teamMessages.length,1)
  assert.equal(g.scoreMessage.image,'assets/cheer-punch.png')
  assert.equal(respond(g,false),true)
  g.time+=3
  assert.equal(rally(g),false)
  g.time+=3
  advanceVote(g)
  assert.ok(g.vote.failedAt)
  assert.equal(g.winner,null)
})

test('match-only and persistent auto-rejection stay independent and never block manual proposals',()=>{
  const settings={}
  const g=behind(settings)
  considerSurrender(g,0)
  assert.ok(respond(g,false,true))
  assert.equal(settings.autoReject,undefined)
  g.time+=6;advanceVote(g)
  g.time+=120;advanceVote(g)
  assert.ok(considerSurrender(g,0))
  assert.deepEqual(g.vote.ballots,[true,false])
  const next=behind(settings)
  considerSurrender(next,0)
  assert.ok(pending(next))
  settings.autoReject=true
  advanceVote(next)
  assert.deepEqual(next.vote.ballots,[true,false])
  assert.ok(!pending(next))
  const later=behind(settings)
  assert.ok(propose(later))
  assert.equal(respond(later,false),false)
  assert.deepEqual(later.vote.ballots,[true])
  const practice=new Match(heroes[0],settings,null,heroes,{},'Hard',{},heroes[1])
  practice.time=600
  assert.equal(propose(practice),false)
  assert.equal(considerSurrender(practice,0),false)
})

test('a crystal kill settles the match even with a deciding surrender vote pending',()=>{
  const g=behind()
  assert.ok(considerSurrender(g,0))
  g.time+=4
  advanceVote(g)
  assert.deepEqual(g.vote.ballots,[true,true,true])
  for(const d of g.defenses.filter(d=>d.team&&d.lane===1).reverse())g.hurt(g.player,d,1e6)
  g.hurt(g.player,g.bases[1],1e6)
  assert.equal(g.winner,0)
  assert.equal(g.vote,null)
  assert.equal(respond(g,true),false)
  assert.equal(g.objectives.at(-1).name,'Crystal')
  assert.ok(!g.objectives.some(e=>e.name==='Surrender'))
})
