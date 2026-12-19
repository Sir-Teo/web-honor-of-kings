import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {preset} from '../web/arcana.js'
import {completeOrder,botPreview,xpNeeded} from '../web/skill-order.js'
import {previewRanks} from '../web/skill-preview.js'

test('every planned upgrade uses its in-match cooldown with the chosen Arcana',()=>{
  for(const h of heroes){
    const order=completeOrder([],1)
    const settings={arcana:{[h.id]:preset('Support')},orders:{[h.id]:order}}
    const g=new Match(h,settings),u=g.player
    const rows=previewRanks(h,settings)
    assert.deepEqual(rows.slice(0,3).map(s=>s.length),[6,6,3])
    for(const [step,i] of order.entries()){
      if(step){u.level++;u.points++;assert.ok(g.upgrade(u,i))}
      const row=rows[i][u.ranks[i]-1]
      assert.equal(row.level,u.level)
      assert.equal(row.cooldown,g.cooldown(u,i),h.name)
      assert.ok(row.details.length)
      assert.doesNotMatch(row.details.join(' '),/NaN|undefined|Infinity/)
    }
  }
})

test('Arcana toggling restores unmodified rank values without changing the saved page',()=>{
  const hero=heroes.find(h=>h.id===142),settings={arcana:{142:preset('Magic')}}
  const page=structuredClone(settings)
  assert.deepEqual(previewRanks(hero,settings)[2][0].details,['159 per strike','887 shield'])
  assert.deepEqual(previewRanks(hero,settings,false)[2][0].details,['150 per strike','850 shield'])
  assert.deepEqual(settings,page)
})

test('Shadow follows the actual ultimate upgrades even when delayed',()=>{
  const hero=heroes.find(h=>h.id===153),order=completeOrder([0,1,0,1,2])
  const rows=previewRanks(hero,{orders:{153:order}})
  assert.deepEqual(rows[3].map(s=>s.level),[1,5,8,12])
  assert.deepEqual(rows[3].map(s=>s.cooldown),[24,22,20,18])
})

test('matchup at each level uses player plans and default bot upgrades independently',async()=>{
  const {levelSkills}=await import('../web/skill-preview.js')
  const {skillDetails}=await import('../web/skill-details.js')
  for(const h of heroes){
    const settings={arcana:{[h.id]:preset('Support')},orders:{[h.id]:completeOrder([],1)}}
    const g=new Match(h,settings)
    for(const u of [g.player,g.heroes[5]]){
      const plan=u===g.player?settings:botPreview(u.hero)
      for(let level=1;level<=15;level++){
        if(level>1){
          u.xp=xpNeeded(u.level)
          g.bot=g.defend=()=>{};g.tick(1/30)
          g.autoUpgrade(u)
        }
        const rows=levelSkills(u.hero,plan,level)
        assert.deepEqual(rows.slice(0,3).map(r=>r.rank),u.ranks)
        for(const [i,rank] of u.ranks.entries()){
          assert.equal(rows[i].cooldown,rank?g.cooldown(u,i):null)
          assert.deepEqual(rows[i].details,skillDetails(u,i,0))
          assert.equal(rows[i].unlock<=level,rank>0)
        }
        if(u.hero.id===153)assert.equal(rows[3].cooldown,24-2*u.ranks[2])
      }
    }
  }
})

test('planned equipment matches battle stats and skills at each purchase without editing saved builds',async()=>{
  const {levelUnit,plannedSkills}=await import('../web/skill-preview.js')
  const {buildFor,indexOf,refreshGear}=await import('../web/equipment.js')
  const {skillDetails}=await import('../web/skill-details.js')
  for(const h of heroes){
    const settings={arcana:{},builds:{[h.id]:buildFor(h).reverse()}}
    const saved=structuredClone(settings)
    const g=new Match(h,settings),u=g.player
    u.level=15
    u.ranks=[6,6,3]
    const plan=buildFor(h,settings.builds,u.common)
    for(let count=0;count<=6;count++){
      u.bag=plan.slice(0,count).map(indexOf)
      refreshGear(u)
      const preview=levelUnit(h,settings,15,count,u.common)
      for(const key of ['bag','max','maxMana','bonus','atk','speed','magic','haste']){
        assert.deepEqual(preview[key],u[key],h.name+' '+key)
      }
      for(const [i,row] of plannedSkills(preview).slice(0,3).entries()){
        assert.equal(row.cooldown,g.cooldown(u,i))
        assert.deepEqual(row.details,skillDetails(u,i,0))
      }
    }
    assert.deepEqual(settings.builds,saved.builds)
  }
})
