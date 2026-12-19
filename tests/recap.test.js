import {breakdown} from '../web/recap-ui.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {snapshot,restoreReport} from '../web/history.js'

function setup(){
  const g=new Match(heroes[0])
  g.bot=g.defend=()=>{};g.wave=Infinity
  return {g,p:g.player,e:g.heroes[5]}
}

test('Recap counts only lost health and separates tower damage from hero credit',()=>{
  const {g,p,e}=setup(),hp=p.hp
  p.shield=150
  g.hurt(e,p,100,false,true)
  g.hurt(e,p,100,false,true)
  g.hurt(e,p,200,true,false,false,'Spell')
  g.hurt(g.defenses.find(u=>u.team===1&&u.kind==='tower'),p,1e6)
  const {hits}=g.lastRecap
  assert.deepEqual(hits.map(h=>h.type),['true','magic','physical'])
  assert.equal(hits[0].amount,50)
  assert.equal(hits[1].cause,'Spell')
  assert.equal(hits[2].source,'Tower')
  assert.equal(g.combatLog.at(-1).killer,e.hero)
  assert.equal(hits.reduce((s,h)=>s+h.amount,0),hp)
})

test('Only the last ten seconds of this life count, with overlapping control counted once',()=>{
  const {g,p,e}=setup()
  g.hurt(e,p,100)
  g.time=10
  p.stun=11;p.silence=11.5
  g.tick(.25)
  g.hurt(e,p,100)
  for(let i=0;i<7;i++)g.tick(.25)
  g.hurt(e,p,1e6)
  const first=g.lastRecap
  assert.equal(first.hits.length,2)
  assert.equal(first.controlled,1.25)
  p.deadUntil=g.time;g.tick(.1)
  g.hurt(e,p,1e6)
  assert.equal(g.lastRecap.hits.length,1)
  assert.equal(g.lastRecap.controlled,0)
  assert.equal(first.hits.length,2)
})

test('History restores player hits, escapes labels and rejects unknown types',()=>{
  const {g,p,e}=setup()
  g.hurt(e,p,1e6)
  g.winner=1
  const record=JSON.parse(JSON.stringify(snapshot(g)))
  assert.deepEqual(restoreReport(record).combatLog[0].recap,g.lastRecap)
  const hit=record.combatLog[0].recap.hits[0]
  hit.source='<script>'
  assert.equal(restoreReport(record).combatLog[0].recap.hits[0].source,'&lt;script&gt;')
  hit.type='bad'
  assert.throws(()=>restoreReport(record))
})

test('saved death recaps group repeated hits per source, cause and damage type',()=>{
  const {g,p,e}=setup()
  const skill=e.hero.skills[0][0]
  g.hurt(e,p,125,false,true,false,skill)
  g.hurt(e,p,175,false,true,false,skill)
  g.hurt(e,p,75,true,false,false,skill)
  g.hurt(g.heroes[6],p,1e6,false,true,false,skill)
  g.winner=1
  const html=breakdown(restoreReport(JSON.parse(JSON.stringify(snapshot(g)))).combatLog[0].recap)
  assert.equal(html.match(/class="recapAction"/g).length,3)
  assert.match(html,/2 hits<\/span><strong>300<\/strong>/)
  assert.equal(html.match(/1 hit<\/span>/g).length,2)
})
