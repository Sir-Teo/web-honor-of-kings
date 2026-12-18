import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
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
