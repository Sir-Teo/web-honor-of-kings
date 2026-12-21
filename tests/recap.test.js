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
  const damage=hit.amount
  hit.amount=0
  assert.throws(()=>restoreReport(record))
  hit.amount=damage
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
  const event=restoreReport(JSON.parse(JSON.stringify(snapshot(g)))).combatLog[0]
  const html=breakdown(event.recap,event)
  assert.match(html,/<em>Killer · Final hit<\/em>/)
  assert.match(html,/<em>Assist<\/em>/)
  assert.equal(html.match(/class="recapAction"/g).length,3)
  assert.match(html,/2 hits<\/span><strong>300<\/strong>/)
  assert.equal(html.match(/1 hit<\/span>/g).length,2)
})

test('a critical Arrow Volley retains its launch label after the buff expires and in history',()=>{
  const pool=heroes.map(h=>h.id===169?heroes.find(o=>o.id===174):h.id===174?heroes.find(o=>o.id===169):h)
  const g=new Match(heroes[0],{},null,pool),p=g.player,e=g.heroes[5]
  assert.equal(e.hero.id,169)
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:20,y:50,hp:10})
  Object.assign(e,{x:27,y:50,ranks:[1,1,1],bonus:{crit:100},multi:.01})
  g.attack(e,p)
  for(let i=0;i<30;i++)g.tick(1/30)
  const hit=g.lastRecap.hits[0]
  assert.ok(hit.at>e.multi)
  assert.equal(hit.cause,'Arrow Volley')
  assert.equal(hit.critical,true)
  g.winner=1
  const saved=restoreReport(JSON.parse(JSON.stringify(snapshot(g)))).combatLog[0].recap
  assert.deepEqual(saved,g.lastRecap)
  assert.match(breakdown(saved),/1 critical/)
  assert.match(breakdown(saved),/skills\/169-0.png/)
})

test('Valiant Charge keeps the critical meter for the next basic attack',()=>{
  const g=new Match(heroes[1]),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{hero:heroes[0],x:51,y:50,charge:3,ranks:[1,0,0],critCharge:85,bonus:{crit:20}})
  g.attack(e,p)
  g.tick(.3)
  assert.equal(g.incoming[0].cause,'Valiant Charge')
  assert.ok(!g.incoming[0].critical)
  assert.equal(e.critCharge,85)
  g.tick(1)
  g.attack(e,p)
  g.tick(.2)
  assert.equal(g.incoming[1].cause,'Basic attack')
  assert.equal(g.incoming[1].critical,true)
  assert.equal(e.critCharge,5)
})

test('the damage ring uses the three APK colors and rounds equal shares to 100%',()=>{
  const hits=['physical','magic','true'].map((type,at)=>({at,type,amount:30,source:'Tower',cause:'Attack'}))
  const html=breakdown({hits,controlled:0})
  assert.match(html,/conic-gradient\(#ec8953 [^)]*#aa4da7 [^)]*#cfe9f7 /)
  assert.deepEqual([...html.matchAll(/<strong>(\d+)%<\/strong>/g)].map(m=>+m[1]),[33,34,33])
  assert.match(html,/3 hits · 90 damage/)
})
