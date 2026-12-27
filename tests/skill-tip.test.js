import test from 'node:test'
import assert from 'node:assert/strict'
import {completeOrder} from '../web/skill-order.js'
import {levelSkills,rankInfo} from '../web/skill-preview.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {skillSummary,upgradeSummary,liveSkillRanks,skillDetails} from '../web/skill-details.js'
import {skillTags} from '../web/skill-tags.js'
import {commonSkills} from '../web/common.js'

test('the three effect slots cover each active hero skill and battle spell',()=>{
  const check=tags=>{
    assert.ok(tags.length>0&&tags.length<=3)
    assert.equal(tags.length,new Set(tags).size)
    assert.ok(tags.every(t=>t.trim().length))
  }
  for(const hero of heroes){
    const p={hero}
    assert.deepEqual(skillTags(p,'passive'),[])
    for(const slot of hero.skills.keys())check(skillTags(p,slot))
    if(hero.id===153)assert.deepEqual(skillTags(p,'shadow'),['Stealth','Speed'])
  }
  for(const common of Object.keys(commonSkills))check(skillTags({common},3))
})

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

test('a delayed ultimate distinguishes manual access from the selected plan',()=>{
  const hero=heroes.find(h=>h.id===166),order=completeOrder([1,0,1,0,1,2])
  const settings={orders:{[hero.id]:order}}
  const g=new Match(hero,settings),p=g.player
  Object.assign(p,{level:3,xp:280,ranks:[1,2,0],points:0})
  assert.match(skillSummary(g,2),/^Learn at Lv. 4 · 120 XP left · Planned Lv. 6 .*Rank 1 .*max HP/)
  assert.equal(rankInfo(hero,2,levelSkills(hero,settings,3)[2]),'Unlocks at Lv. 4 · Planned Lv. 6')
  Object.assign(p,{level:4,xp:0,points:1})
  assert.equal(g.suggestedSkill(p),0)
  assert.match(skillSummary(g,2),/^Available · Planned Lv. 6/)
  assert.ok(g.upgrade(p,2))
  assert.doesNotMatch(skillSummary(g,2),/Planned|XP left/)
  assert.deepEqual(p.skillOrder,order)
})

test('skill summaries show the missing whole MP through cooldown expiry and natural recovery',()=>{
  for(const hero of heroes){
    const g=new Match(hero),p=g.player
    Object.assign(p,{level:4,ranks:[1,1,1]})
    for(const [i,cost] of hero.cost.entries()){
      p.mana=0
      if(cost){
        p.cd[i]=g.time+.3
        assert.ok(skillSummary(g,i).endsWith('1s left · Need '+cost+' more MP'))
        p.cd[i]=g.time
        p.mana=cost-.01
        assert.match(skillSummary(g,i),/ · Need 1 more MP$/)
        assert.doesNotMatch(skillSummary(g,i),/Ready/)
      }
      p.mana=cost
      assert.match(skillSummary(g,i),/ · Ready$/)
      assert.doesNotMatch(skillSummary(g,i),/Need .* MP/)
    }
  }
})

test('a held skill becomes affordable on the same combat step the cast succeeds',()=>{
  const g=new Match(heroes.find(h=>h.id===142)),p=g.player
  Object.assign(p,{x:50,y:50,mana:39.75})
  for(let step=0;step<3;step++){
    assert.match(skillSummary(g,0),/Need 1 more MP/)
    assert.equal(g.cast(p,0),false)
    assert.equal(p.cd[0],0)
    g.tick(1/30)
  }
  assert.match(skillSummary(g,0),/ · Ready$/)
  assert.ok(g.cast(p,0))
  assert.ok(p.mana>=0&&p.mana<1)
})
