import test from 'node:test'
import assert from 'node:assert/strict'
import {reportAttributes} from '../web/report-attributes.js'
import {levelUnit} from '../web/skill-preview.js'
import {heroes} from '../web/heroes.js'
import {attributes} from '../web/progression.js'
import {indexOf} from '../web/equipment.js'
import {defense} from '../web/mitigation.js'
import {attackRate,attackInterval} from '../web/attack-speed.js'

const rows=u=>Object.fromEntries(reportAttributes(u).map(([k,...pair])=>[k,pair]))
const pick=id=>heroes.find(h=>h.id===id)

test('hero attributes show the same level across both columns for every build',()=>{
  for(const h of heroes)for(const level of [1,8,15]){
    const u=levelUnit(h,{},level,level===1?0:6,h.lane==='Jungle'?'smite':'flash')
    const r=rows(u)
    const base=attributes(h,level)
    const rested=h.id===193||u.boots===1426
    assert.equal('Speed out of combat' in r,rested,h.name)
    assert.equal(Object.keys(r).length,20+Number(rested)+Number(!!h.mana))
    const reach=String(Math.round(h.range*100))
    assert.deepEqual(r['Attack range'],[reach,reach])
    assert.deepEqual(r['HP per 5s'],[String(base.regen),String(base.regen+(u.bonus.regen||0))])
    if(h.mana)assert.equal(+r['MP per 5s'][0],+base.manaRegen.toFixed(2))
    else assert.ok(!('MP per 5s' in r))
    assert.doesNotMatch(JSON.stringify(r),/undefined|NaN|Infinity/)
    assert.deepEqual(r['Max HP'],[String(base.hp),String(u.max)])
    assert.equal(+r['Physical defense'][0],base.armor)
    assert.equal(+r['Magic defense'][0],base.resist)
    assert.equal(+r['Physical defense'][1],+defense(u,0,false).toFixed(2))
    assert.equal(+r['Magic defense'][1],+defense(u,0,true).toFixed(2))
    assert.equal(r[h.id===537?'Ranged interval':'Attack interval'][1],attackInterval(h.id,attackRate(u,0)).toFixed(2)+'s')
    assert.deepEqual(rows({...u,stun:4,spirit:100,azure:5,hp:0,brand:7,brandRate:.4,bonus:{attack:99},hiddenUntil:10}),r)
  }
})

test('learned passives stay in both columns and gear effects only affect the build',()=>{
  const unit={hero:pick(167),level:15,bag:[indexOf(1133)]}
  const w=rows(unit)
  assert.equal(w['Critical rate'][0],'20%')
  assert.equal(w['Critical damage'][0],'150%')
  assert.ok(parseFloat(w['Critical damage'][1])>150)
  const sun=rows({...unit,hero:pick(118),bag:[indexOf(1422)],ranks:[6,6,3]})
  assert.deepEqual(sun['Cooldown reduction'],['15%','15%'])
  assert.deepEqual(sun['Control resistance'],['0%','25%'])
  const angela=rows({...unit,hero:pick(142),bag:[1212,1424,1226].map(indexOf)})
  assert.deepEqual(angela['HP per 5s'],['77','77'])
  assert.deepEqual(angela['MP per 5s'],['32','198'])
  const arthur=rows({...unit,hero:pick(166),bag:[]})
  assert.deepEqual(arthur['Max mana'],['—','—'])
  assert.ok(+arthur['Physical defense'][1]>0)
  assert.ok(Object.values(arthur).every(([a,b])=>a===b))
})

test('a recorded build distinguishes attack lifesteal from the single Recuperation passive',()=>{
  const r=rows({hero:pick(166),level:15,bag:[1132,1132,1114].map(indexOf)})
  assert.deepEqual(r['Physical lifesteal'],['0%','58%'])
  assert.deepEqual(r['Physical skill lifesteal'],['0%','25%'])
})
