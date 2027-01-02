import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {preset} from '../web/arcana.js'
import {completeOrder,botPreview,xpNeeded} from '../web/skill-order.js'
import {previewRanks,previewPassive} from '../web/skill-preview.js'
import {passiveDetails} from '../web/passive-details.js'
import {refreshGear} from '../web/equipment.js'

test('passives use battle values at early, middle and maximum level for every hero',()=>{
  for(const h of heroes){
    const settings={arcana:{[h.id]:preset('Magic')}}
    const u=new Match(h,settings).player
    const rows=previewPassive(h,settings)
    assert.deepEqual(rows.map(r=>r.level),[1,8,15])
    for(const {level,detail} of rows){
      u.level=level
      refreshGear(u)
      assert.match(detail,/\d/,h.name)
      assert.doesNotMatch(detail,/NaN|undefined|Infinity/)
      assert.equal(detail,passiveDetails(u,1),h.name)
    }
  }
})

test('Wish of the Living separates wave damage from the empowered attack and its one heal',()=>{
  const h=heroes.find(h=>h.id===537)
  const rows=previewPassive(h,{},false)
  assert.deepEqual(rows.map(r=>r.detail.split(' · ').at(-1)),[
    'Wave deals 129 physical + 64 magic damage',
    'Wave deals 194 physical + 96 magic damage',
    'Wave deals 260 physical + 128 magic damage'
  ])
  const u=new Match(h,{}).player
  Object.assign(u,{resolve:4,level:1,atk:200,magic:400})
  assert.equal(passiveDetails(u),'4/6 Resolve · 225 bonus magic damage · 75 HP restored · Wave deals 150 physical + 169 magic damage')
})

test('The Great Sage shows critical and ordinary staff damage without consuming a buff',()=>{
  const h=heroes.find(h=>h.id===167)
  assert.deepEqual(previewPassive(h,{},false).map(r=>r.detail),[
    '648 empowered damage · 972 critical','802 empowered damage · 1203 critical',
    '956 empowered damage · 1434 critical'
  ])
  for(const withArcana of [false,true]){
    const settings=withArcana?{arcana:{}}:{}
    const u=new Match(h,settings).player
    Object.assign(u,{empowered:20,critCharge:80})
    assert.equal(passiveDetails(u,10),previewPassive(h,settings,withArcana)[0].detail)
    assert.deepEqual([u.empowered,u.critCharge],[20,80])
  }
})

test('passive healing in Pause respects the current time and anti-healing',()=>{
  const u=new Match(heroes.find(h=>h.id===114),{}).player
  u.wounded=12
  assert.match(passiveDetails(u,11),/^28 HP/)
  assert.match(passiveDetails(u,12),/^280 HP/)
})

test('Spear Will previews use the same HP recovery and finisher as combat',()=>{
  const hero=heroes.find(h=>h.id===538)
  const levels=previewPassive(hero,{},false)
  assert.deepEqual(levels[0].spear,{shield:260,heal:90,finalHeal:180,wildfire:306})
  const u=new Match(hero,{}).player
  Object.assign(u,{wounded:12,atk:173})
  assert.match(passiveDetails(u,11), /9 \/ 9 \/ 18 HP at 2 stacks/)
  assert.match(passiveDetails(u,12), /90 \/ 90 \/ 180 HP at 2 stacks/)
})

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
  assert.deepEqual(previewRanks(hero,settings)[2][0].details,['159 per strike','887 shield','2750 total for 12 hits from 0 stacks'])
  assert.deepEqual(previewRanks(hero,settings,false)[2][0].details,['150 per strike','850 shield','2589 total for 12 hits from 0 stacks'])
  assert.deepEqual(settings,page)
})

test('Shadow follows the actual ultimate upgrades even when delayed',()=>{
  const hero=heroes.find(h=>h.id===153),order=completeOrder([0,1,0,1,2])
  const rows=previewRanks(hero,{orders:{153:order}})
  assert.deepEqual(rows[3].map(s=>s.level),[1,5,8,12])
  assert.deepEqual(rows[3].map(s=>s.cooldown),[24,24,24,24])
})

test('matchup at each level uses player plans and default bot upgrades independently',async()=>{
  const {levelUnit,plannedSkills}=await import('../web/skill-preview.js')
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
        const rows=plannedSkills(levelUnit(u.hero,plan,level))
        assert.deepEqual(rows.slice(0,3).map(r=>r.rank),u.ranks)
        for(const [i,rank] of u.ranks.entries()){
          assert.equal(rows[i].cooldown,rank?g.cooldown(u,i):null)
          assert.deepEqual(rows[i].details,skillDetails(u,i,0))
          assert.equal(rows[i].unlock<=level,rank>0)
        }
        if(u.hero.id===153)assert.equal(rows[3].cooldown,24)
      }
    }
  }
})

test('planned equipment matches battle stats and skills at each purchase without editing saved builds',async()=>{
  const {levelUnit,plannedSkills}=await import('../web/skill-preview.js')
  const {buildFor,indexOf}=await import('../web/equipment.js')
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
      assert.equal(passiveDetails(preview),passiveDetails(u),h.name)
      for(const [i,row] of plannedSkills(preview).slice(0,3).entries()){
        assert.equal(row.cooldown,g.cooldown(u,i))
        assert.deepEqual(row.details,skillDetails(u,i,0))
      }
    }
    assert.deepEqual(settings.builds,saved.builds)
  }
})
