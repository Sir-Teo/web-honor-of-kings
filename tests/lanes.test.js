import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,teamFor} from '../web/heroes.js'
import {positions,assigned} from '../web/lanes.js'
import {spellFor} from '../web/loadouts.js'
import {Match} from '../web/game.js'
import {snapshot,restoreReport} from '../web/history.js'
import {buildFor,indexOf,items} from '../web/equipment.js'

test('every hero can take each lane without duplicate heroes or missing positions',()=>{
  for(const hero of heroes)for(const [lane] of positions){
    const original=hero.lane
    const pick=assigned(hero,lane)
    const pool=[hero,...heroes.filter(h=>h.id!==hero.id)]
    const g=new Match(pick,{},null,pool)
    assert.equal(g.player.hero.lane,lane)
    assert.equal(g.heroes.length,10)
    assert.equal(new Set(g.heroes.map(u=>u.hero.id)).size,10)
    assert.deepEqual(g.heroes.slice(0,5).map(u=>u.hero),teamFor(pick,pool))
    for(const t of [0,1])assert.equal(new Set(g.heroes.filter(u=>u.team===t).map(u=>u.hero.lane)).size,5)
    assert.equal(hero.lane,original)
    assert.equal(g.player.common,spellFor(pick,{}))
    if(lane==='Jungle'){
      assert.equal(g.player.common,'smite')
      assert.ok(items[indexOf(buildFor(pick)[0])].jungle)
    }
    if(lane==='Roaming')assert.ok(items[indexOf(buildFor(pick)[0])].roam)
  }
})

test('saved common skill choices take priority and reports restore valid assignments only',()=>{
  const hero=heroes[0],pick=assigned(hero,'Jungle')
  assert.equal(spellFor(pick,{spells:{[hero.id]:'flash'}}),'flash')
  const g=new Match(pick)
  g.winner=1
  const record=JSON.parse(JSON.stringify(snapshot(g)))
  assert.equal(restoreReport(record).player.hero.lane,'Jungle')
  record.heroes[0].lane='<script>'
  assert.equal(restoreReport(record).player.hero,hero)
  delete record.heroes[0].lane
  assert.equal(restoreReport(record).player.hero,hero)
})
