import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {skillSummary,upgradeSummary,liveSkillRanks,skillDetails} from '../web/skill-details.js'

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

test('rank comparisons keep the live build and buffs and show the earliest legal levels',()=>{
  for(const hero of heroes){
    const g=new Match(hero),p=g.player
    Object.assign(p,{level:5,ranks:[2,1,1],points:1,haste:.85,magic:165,azure:g.time+30,bonus:{attack:100,health:500}})
    for(const i of [0,1,2]){
      const rows=liveSkillRanks(g,i)
      assert.deepEqual(rows.map(r=>r.level),i===2?[4,8,12]:[1,3,5,7,9,11])
      for(const [n,row] of rows.entries()){
        assert.equal(row.rank,n+1)
        const u={...p,ranks:p.ranks.slice()}
        u.ranks[i]=row.rank
        assert.equal(row.cooldown,g.cooldown(u,i))
        assert.deepEqual(row.details,skillDetails(u,i,g.time))
        assert.ok(row.details.length,hero.name)
        assert.doesNotMatch(row.details.join(' '),/undefined|NaN|Infinity/)
      }
    }
    if(hero.id===153){
      const rows=liveSkillRanks(g,3)
      assert.deepEqual(rows.map(r=>r.level),[1,4,8,12])
      assert.deepEqual(rows.map(r=>r.cooldown),[24,22,20,18])
    }
    assert.deepEqual(p.ranks,[2,1,1])
    assert.equal(p.points,1)
  }
})
