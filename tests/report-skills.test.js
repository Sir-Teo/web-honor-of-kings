import assert from 'node:assert/strict'
import test from 'node:test'
import {heroes} from '../web/heroes.js'
import {levelUnit,reportSkills} from '../web/skill-preview.js'
import {skillCooldown} from '../web/skill-cooldown.js'
import {skillDetails} from '../web/skill-details.js'
import {passiveDetails} from '../web/passive-details.js'
import {indexOf} from '../web/equipment.js'
import {equippedSpell} from '../web/common.js'

test('reported effects match casts with recorded gear and Arcana across the roster',()=>{
  for(const h of heroes)for(const level of [1,8,15]){
    const u=levelUnit(h,{},level,level===1?0:6,h.lane==='Jungle'?'smite':'flash')
    const before=structuredClone(u)
    const {skills,passive,spell}=reportSkills(u)
    assert.deepEqual(u,before)
    assert.deepEqual(spell,equippedSpell(u))
    assert.equal(passive,passiveDetails(u))
    assert.doesNotMatch(passive,/NaN|undefined|Infinity/)
    assert.equal(skills.length,h.id===153?4:3)
    for(const [i,{rank,rows}] of skills.entries()){
      assert.equal(rank,i===3?u.ranks[2]+1:u.ranks[i])
      assert.equal(rows.length,[6,6,3,4][i])
      for(const row of rows){
        assert.ok(row.cooldown>0)
        assert.doesNotMatch(row.details.join(' '),/NaN|undefined|Infinity/)
        if(i===3)continue
        const p={...u,ranks:u.ranks.slice()}
        p.ranks[i]=row.rank
        assert.deepEqual(row.details,skillDetails(p,i,0))
        assert.equal(row.cooldown,skillCooldown(p,i,0))
      }
    }
  }
})

test('only public report fields affect the preview, including upgrades to common skills',()=>{
  const u=levelUnit(heroes[1],{},8,0,'execute')
  u.bag=[indexOf(1423)]
  const report=reportSkills(u)
  assert.ok(report.spell.cd<60)
  assert.deepEqual(reportSkills(new Proxy(u,{get(o,k){
    assert.ok(['hero','level','ranks','arcana','common','bag','inactiveRoam'].includes(k),k)
    return o[k]
  }})),report)
  // The public warning changes the gear used for scaling, even when
  // the same item is still listed as owned on the scoreboard.
  const support={...u,bag:[...u.bag,indexOf(1724)]}
  assert.notDeepEqual(reportSkills(support),report)
  assert.deepEqual(reportSkills({...support,inactiveRoam:1724}),report)
  assert.equal(reportSkills({...u,common:'smite',bag:[indexOf(1531)]}).spell.name,'Smite Aura')
})

test('legacy records leave ranks and common skill unknown, even with cooldown boots',()=>{
  const {skills,spell}=reportSkills({hero:heroes.find(h=>h.id===153),level:5,bag:[indexOf(1423)]})
  assert.equal(spell,null)
  assert.equal(skills.length,4)
  assert.ok(skills.every(s=>s.rank===null))
  assert.deepEqual(skills[3].rows.map(r=>r.level),[1,4,8,12])
})
