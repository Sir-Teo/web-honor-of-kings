import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {practiceBoss,drillLock} from '../web/practice.js'
import {pitGuide} from '../web/pit-guide.js'
import {beginCounter,beginRiverAttack} from '../web/river-attacks.js'
import {riverPhase,riverTick,spawnRiverBoss} from '../web/river.js'
import {open} from '../web/nav.js'

function setup(){
  const g=new Match(heroes[1],{auto:false},null,heroes,null,'Standard',null,heroes[0])
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  advance(3)
  return {g,p:g.player,advance}
}

test('drills start at the open edge of either pit without advancing time or granting rewards',()=>{
  for(const [i,kind] of [[0,'sweep'],[0,'slam'],[1,'pulse'],[1,'slam']]){
    const {g,p,advance}=setup()
    const b=g.bosses[i],other=g.bosses[1-i],start=g.time,life=b.life
    assert.ok(practiceBoss(g,b,kind))
    assert.ok(open(p.x,p.y))
    assert.equal(g.time,start)
    assert.equal(b.life,life+1)
    assert.equal(b.hp,b.max)
    assert.equal(other.hp,0)
    assert.equal(other.deadUntil,240)
    assert.equal(g.objectives.length,0)
    advance(29)
    assert.ok(!b.impact&&!b.monsterStrike)
    advance(3)
    assert.equal(b.impact.kind,kind)
    advance(120)
    assert.ok(p.hp<p.max&&b.impact.hit)
    const hp=p.hp
    advance(120)
    assert.ok(p.hp>=hp&&!b.monsterStrike)
    assert.ok(!b.aggro)
  }
})

test('restarting before contact cancels both scheduled casts and active attacks',()=>{
  const {g,p,advance}=setup(),b=g.bosses[1]
  assert.ok(practiceBoss(g,b,'slam'))
  advance(25)
  assert.ok(practiceBoss(g,b,'pulse'))
  advance(20)
  assert.equal(b.impact,null)
  advance(14)
  assert.equal(b.impact.kind,'pulse')
  assert.match(pitGuide(g,b,1),/Next hit in/)
  assert.ok(practiceBoss(g,b,'slam'))
  assert.equal(b.impact,null)
  advance(50)
  assert.equal(b.impact.kind,'slam')
  assert.equal(p.hp,p.max)
  Object.assign(p,p.spawn)
  assert.doesNotMatch(pitGuide(g,b,1),/Next hit in/)
})

test('guides follow upgrades, avoid phase changes and never reveal a future storm pit',()=>{
  const {g,p,advance}=setup(),b=g.bosses[1]
  g.time=470
  b.deadUntil=670
  assert.match(pitGuide(g,b,1),/Dark Tyrant/)
  assert.match(pitGuide(g,b,1),/six times/)
  g.time=598
  assert.ok(!practiceBoss(g,b,'pulse'))
  g.time=600
  riverTick(g,b,0)
  assert.ok(practiceBoss(g,b,'pulse'))
  advance(125)
  assert.equal(b.impact.count,6)
  assert.ok(p.pitSunder>g.time)
  g.time=1200
  riverPhase(g)
  assert.ok(!practiceBoss(g,b,'pulse'))
  assert.ok(drillLock(g,g.storm))
  riverTick(g,g.storm,0)
  assert.ok(!drillLock(g,g.storm))
  assert.ok(practiceBoss(g,g.storm,'slam'))
  advance(35)
  assert.equal(g.storm.impact.kind,'slam')
  assert.equal(g.storm.impact.x,g.storm.x)
  assert.match(pitGuide(g,g.storm,0),/six times/)
  assert.match(pitGuide(g,g.storm,0),/0.87s/)
})

test('normal matches, defeated heroes and locked actions cannot start a drill',()=>{
  const match=new Match(heroes[0])
  assert.ok(!practiceBoss(match,match.bosses[0],'slam'))
  assert.doesNotMatch(pitGuide(match,match.bosses[0],0),/data-drill/)
  const {g,p}=setup(),b=g.bosses[0],x=p.x
  assert.ok(!practiceBoss(g,b,'pulse'))
  p.stun=g.time+1
  assert.ok(!practiceBoss(g,b,'sweep'))
  p.stun=0
  p.hp=0
  assert.ok(!practiceBoss(g,b,'sweep'))
  assert.equal(b.hp,0)
  assert.equal(p.x,x)
})

test('the guide separates observed cooldowns from impact times and never reveals past casts in fog',()=>{
  const g=new Match(heroes[1]),p=g.player,b=g.bosses[0]
  const guide=()=>pitGuide(g,b,0)
  g.time=245
  riverTick(g,b,0)
  const rival=g.heroes.find(h=>h.team!==p.team)
  Object.assign(rival,b.spawn)
  beginRiverAttack(g,b,rival,'sweep')
  beginCounter(g,b,rival)
  g.time+=3
  riverTick(g,b,0)
  Object.assign(p,b.spawn)
  assert.doesNotMatch(guide(),/pit-recovery/)
  g.time=260
  beginRiverAttack(g,b,p,'sweep')
  beginCounter(g,b,p)
  assert.match(guide(),/Next hit in/)
  assert.match(guide(),/CD 12\.0s/)
  assert.match(guide(),/CD 6\.0s/)
  g.time=263
  beginRiverAttack(g,b,p,'slam')
  assert.match(guide(),/CD 10\.0s/)
  assert.match(guide(),/CD 9\.0s/)
  assert.match(guide(),/CD 3\.0s/)
  Object.assign(p,p.spawn)
  assert.doesNotMatch(guide(),/pit-recovery|Next hit in/)
  Object.assign(p,b.spawn)
  g.time=266
  assert.equal(guide().match(/pit-recovery/g).length,2)
  spawnRiverBoss(b,g.time)
  assert.doesNotMatch(guide(),/pit-recovery/)
})
