import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {healAim} from '../web/heal-aim.js'
import {shape} from '../web/aim.js'
import {snapshot,restoreReport} from '../web/history.js'

test('Ally healing counts health actually restored to friendly heroes and survives history reloads',()=>{
  const g=new Match(heroes.find(h=>h.id===184)),[p,a,b]=g.heroes
  g.bot=g.defend=()=>{};g.wave=Infinity
  for(const u of [p,a,b])Object.assign(u,{x:50,y:50})
  p.hp-=500;a.hp-=10;b.hp-=500;b.wounded=3
  const m=g.add(0,'minion',{x:50,y:50},500,0,0)
  m.hp=80
  g.cast(p,0)
  g.tick(.1)
  assert.equal(p.healing,10+30)
  assert.equal(m.hp,110)
  g.useCommon(p)
  assert.ok(Math.abs(p.healing-40-.075*b.max)<1e-8)
  g.winner=0
  const report=snapshot(g)
  assert.equal(restoreReport(report).player.healing,p.healing)
  delete report.heroes[0].healing
  assert.equal(restoreReport(report).player.healing,0)
})

test('Heal aim follows the exact range, penalties, Bloodline and missing HP of the actual cast',()=>{
  const g=new Match(heroes.find(h=>h.id===184)),[p,a,b,c,d]=g.heroes
  for(const [i,h] of [p,a,b,c,d].entries())
    Object.assign(h,{x:50+3*i,y:50,hp:1000,max:4000})
  p.hp=3900
  b.defenseItems=new Set([1334])
  c.wounded=1
  const aim=()=>healAim(g,shape(p.hero,3,'heal'))
  const before=g.heroes.map(h=>h.hp)
  const plan=aim()
  assert.equal(plan.name,'Heal')
  assert.deepEqual(plan.targets.map(h=>h.amount),[100,600,810,300])
  assert.deepEqual(before,g.heroes.map(h=>h.hp))
  g.input.cancel=true
  assert.equal(aim(),undefined)
  g.input.cancel=false
  assert.ok(g.useCommon(p))
  assert.deepEqual(g.heroes.slice(0,5).map((u,i)=>Math.round(u.hp-before[i])),[100,600,810,300,0])
})

test('Hymn and Tune keep full-health recipients, switch by HP fraction and clear on a failed aim',()=>{
  const g=new Match(heroes.find(h=>h.id===184)),[p,a,b]=g.heroes
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(a,{x:54,y:50,hp:2000,max:4000})
  Object.assign(b,{x:55,y:50,hp:2100,max:5000})
  const aim=i=>healAim(g,shape(p.hero,i))
  assert.deepEqual(aim(0).targets.map(row=>row.amount),[0,60])
  assert.equal(aim(2).targets[0].target===b,true)
  b.x=55.001
  assert.equal(aim(2).targets[0].target===a,true)
  assert.equal(aim(1),undefined)
  g.input.castError='No mana'
  assert.equal(aim(0),undefined)
})
