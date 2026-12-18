import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,draftPool,teamFor} from '../web/heroes.js'
import {Match} from '../web/game.js'

test('draft retains its allies, covers each role twice and never duplicates a hero',()=>{
  let seed=42
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
  const bots=new Set()
  for(const pick of heroes){
    const pool=draftPool(random)
    const g=new Match(pick,{},null,pool)
    assert.deepEqual(g.heroes.slice(0,5).map(u=>u.hero),teamFor(pick,pool))
    assert.equal(g.player.hero,pick)
    assert.equal(new Set(g.heroes.map(u=>u.hero)).size,10)
    for(const team of [0,1]){
      const side=g.heroes.filter(u=>u.team===team)
      assert.equal(new Set(side.map(u=>u.hero.lane)).size,5)
      assert.equal(new Set(side.map(u=>u.lane)).size,3)
    }
    for(const u of g.heroes.slice(1))bots.add(u.hero)
  }
  assert.equal(bots.size,heroes.length)
})
