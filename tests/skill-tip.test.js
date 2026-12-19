import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {skillSummary,upgradeSummary} from '../web/skill-details.js'

test('previewing each available rank agrees with upgrading and never consumes a skill point',()=>{
  for(const hero of heroes){
    const g=new Match(hero),p=g.player
    p.level=15
    p.ranks=[0,0,0]
    p.points=15
    p.haste=.9
    p.magic=120
    for(const i of [0,1,2]){
      const label=hero.name+' '+hero.skills[i][0]
      while(g.canUpgrade(p,i)){
        const ranks=[...p.ranks],points=p.points
        const preview=upgradeSummary(g,i)
        assert.deepEqual(p.ranks,ranks,label)
        assert.equal(p.points,points,label)
        assert.ok(preview.startsWith('Rank '+(p.ranks[i]+1)+' · '),label)
        assert.doesNotMatch(preview,/undefined|NaN|Infinity/,label)
        assert.ok(g.upgrade(p,i),label)
        assert.ok(skillSummary(g,i).replace(' · Suggested upgrade','').startsWith(preview),label)
      }
      assert.equal(upgradeSummary(g,i),'',label)
    }
    assert.equal(p.points,0)
  }
})
